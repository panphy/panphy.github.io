// Theme Toggle
window.PanPhyThemeToggle.mount(document.getElementById('theme-button'));

// Offline font fallback
function updateOfflineFontState() {
  document.documentElement.classList.toggle('offline-font', !navigator.onLine);
}
window.addEventListener('online', updateOfflineFontState);
window.addEventListener('offline', updateOfflineFontState);
updateOfflineFontState();

// Helper to get CSS variable colors
function getCssVar(name) {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

// Canvas labels use the page fonts: the body face for names, the mono face for tick values.
const CANVAS_FONT = getCssVar('--font-body') || 'Figtree, system-ui, sans-serif';
const CANVAS_MONO = getCssVar('--font-mono') || '"IBM Plex Mono", monospace';

// Physics lives in physics.js and scenario data in scenarios.js
const { SPEED_LIMIT, gammaOf, boost, velocityInFrame, speedText, frameToS, pairMeasure, rodMeasures, clockTick } = window.LorentzPhysics;

window.addEventListener("load", function () {
  const canvas = document.getElementById("minkowskiCanvas");
  const ctx = canvas.getContext("2d");
  // Drawing uses an 800 × 600 view; the bitmap is that times the device pixel ratio
  const VIEW_W = 800;
  const VIEW_H = 600;
  let pixelRatio = 1;
  function sizeCanvasBitmap() {
    const ratio = Math.min(3, Math.max(1, window.devicePixelRatio || 1));
    if (ratio === pixelRatio && canvas.width === Math.round(VIEW_W * ratio)) return false;
    pixelRatio = ratio;
    canvas.width = Math.round(VIEW_W * ratio);
    canvas.height = Math.round(VIEW_H * ratio);
    return true;
  }
  sizeCanvasBitmap();

  const speedSlider = document.getElementById("speedSlider");
  const speedInput = document.getElementById("speedInput");
  const gammaValue = document.getElementById("gammaValue");
  const velocitySlider = document.getElementById("velocitySlider");
  const velocityInput = document.getElementById("velocityInput");
  const uPrimeValue = document.getElementById("uPrimeValue");

  // Axes shown: "S", "Sp" or "both". Each frame's grid shows only when its axes are alone.
  let axesShown = "both";
  const axesButtons = [...document.querySelectorAll("#axesGroup [data-axes]")];
  const tableToggleBtn = document.getElementById("tableToggleBtn");
  const velocityToggle = document.getElementById("velocityToggle");
  const hyperbolaToggle = document.getElementById("hyperbolaToggle");
  const simultaneityToggle = document.getElementById("simultaneityToggle");
  const rodToggle = document.getElementById("rodToggle");
  const rodInput = document.getElementById("rodInput");
  const rodLengthValue = document.getElementById("rodLengthValue");
  const clockControls = document.getElementById("clockControls");
  const rodControls = document.getElementById("rodControls");
  const nowRow = document.getElementById("nowRow");
  const nowSlider = document.getElementById("nowSlider");
  const nowInput = document.getElementById("nowInput");
  const nowPlayBtn = document.getElementById("nowPlayBtn");
  const scenarioSelect = document.getElementById("scenarioSelect");
  const pairPanel = document.getElementById("pairPanel");
  const pairCells = {
    title: document.getElementById("pairTitle"),
    cls: document.getElementById("pairClass"),
    order: document.getElementById("pairOrder"),
    dx: document.getElementById("pairDx"),
    dxp: document.getElementById("pairDxp"),
    dt: document.getElementById("pairDt"),
    dtp: document.getElementById("pairDtp"),
    s2: document.getElementById("pairS2"),
    properLabel: document.getElementById("pairProperLabel"),
    proper: document.getElementById("pairProper")
  };
  const viewButtons = {
    S: document.getElementById("viewSBtn"),
    Sp: document.getElementById("viewSpBtn")
  };

  const addEventBtn = document.getElementById("addEventBtn");
  const removeAllEventsBtn = document.getElementById("removeAllEventsBtn");
  const alignFramesBtn = document.getElementById("alignFramesBtn");

  const diagramContainer = document.getElementById("diagramContainer");
  const controlsContainer = document.getElementById("controlsContainer");
  const coordinatesDiv = document.getElementById("coordinates");
  const contextMenu = document.getElementById("contextMenu");
  const contextRemoveEvent = document.getElementById("contextRemoveEvent");

  // Up to two selected events: the last one shows projection lines, and
  // a pair shows the interval between them
  let selection = [];
  const primarySelection = () => {
    const p = selection[selection.length - 1];
    return p && events.includes(p) ? p : null;
  };
  function toggleSelection(p) {
    if (selection.includes(p)) {
      selection = selection.filter(q => q !== p);
    } else {
      selection.push(p);
      if (selection.length > 2) selection.shift();
    }
  }
  function focusSelection(p) {
    if (primarySelection() === p) return false;
    selection = selection.filter(q => q !== p);
    selection.push(p);
    if (selection.length > 2) selection.shift();
    return true;
  }
  let draggingEvent = null;
  let contextEvent = null;
  let longPressTimeout = null;

  let didDrag = false;
  let mouseDownPos = { x: 0, y: 0 };
  const DRAG_THRESHOLD = 5;
  let draggingCanvas = false;
  let draggingNow = null;
  let canvasDragStart = { x: 0, y: 0 };
  let originStart = { x: 0, y: 0 };

  let origin = { x: VIEW_W * 0.5, y: VIEW_H * 0.9 };
  const scale = 80;
  const PAN_EDGE_MARGIN_UNITS = 0.5;
  const PAN_EDGE_MARGIN_PX = PAN_EDGE_MARGIN_UNITS * scale;
  const FRAME_ALIGNMENT_EPSILON = 1e-6;
  const COORD_LIMIT = 99;
  const COORDINATES_MIN_HEIGHT = 220;

  const EVENT_RADIUS = 7;
  const MOUSE_HIT_RADIUS = EVENT_RADIUS + 6;
  const TOUCH_HIT_RADIUS = EVENT_RADIUS + 25;
  const TOUCH_SELECT_RADIUS = 50;

  const SNAP_THRESHOLD = 0.1; // snap when within 0.1 units of an integer

  // The diagram is drawn in a display frame moving at tanh(viewRapidity)
  // relative to S: 0 for the S view, v for the S′ view, in between while
  // the view switch animates. Events and u are always stored in S.
  const VIEW_ANIMATION_MS = 600;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const coarsePointer = window.matchMedia("(pointer: coarse)");
  let viewFrame = "S";
  let viewRapidity = 0;
  let viewAnimation = null;
  let viewAnimationFrame = null;

  function snapToGrid(value) {
    const rounded = Math.round(value);
    return Math.abs(value - rounded) < SNAP_THRESHOLD ? rounded : value;
  }

  function clientToCanvas(clientX, clientY) {
    const r = canvas.getBoundingClientRect();
    return {
      x: (clientX - r.left) * (VIEW_W / r.width),
      y: (clientY - r.top) * (VIEW_H / r.height)
    };
  }

  let events = [];
  let nextEventLabelCode = "A".charCodeAt(0);
  let availableLabels = [];

  function getSpeed() {
    return parseFloat(speedSlider.value);
  }

  function getObjectVelocity() {
    return parseFloat(velocitySlider.value);
  }

  function viewVelocity() {
    return Math.tanh(viewRapidity);
  }

  function toDisplay(pt) {
    return boost(pt, viewVelocity());
  }

  function fromDisplay(pt) {
    return boost(pt, -viewVelocity());
  }

  function isAligned(w) {
    return Math.abs(w) < FRAME_ALIGNMENT_EPSILON;
  }

  function syncControlPanelHeight() {
    if (window.matchMedia("(max-width: 900px)").matches) {
      controlsContainer.style.removeProperty("height");
      return;
    }

    const leftPanelHeight = Math.round(diagramContainer.getBoundingClientRect().height);
    if (leftPanelHeight <= 0) return;
    // Match the diagram card. When the panel needs more room, grow only until the
    // table shows its header and a few rows; past that the table scrolls.
    controlsContainer.style.removeProperty("height");
    const naturalHeight = controlsContainer.getBoundingClientRect().height;
    const naturalOnly = coordinatesDiv.hidden;
    const tableTop = coordinatesDiv.getBoundingClientRect().top - controlsContainer.getBoundingClientRect().top;
    const pairHeight = pairPanel.hidden ? 0 : pairPanel.getBoundingClientRect().height + 22;
    const scrollingHeight = naturalOnly ? naturalHeight : Math.ceil(tableTop + COORDINATES_MIN_HEIGHT + pairHeight + 20);
    controlsContainer.style.height = `${Math.max(leftPanelHeight, Math.min(naturalHeight, scrollingHeight))}px`;
  }

  function getNextLabel() {
    if (availableLabels.length > 0) {
      availableLabels.sort();
      return availableLabels.shift();
    } else {
      let label = String.fromCharCode(nextEventLabelCode);
      nextEventLabelCode++;
      return label;
    }
  }


  function toCanvasCoords(x, t) {
    return {
      x: origin.x + x * scale,
      y: origin.y - t * scale
    };
  }
  function toMinkowskiCoords(cx, cy) {
    return {
      x: (cx - origin.x) / scale,
      t: (origin.y - cy) / scale
    };
  }

  function clampToRange(value, min, max) {
    if (min > max) return (min + max) * 0.5;
    return Math.min(max, Math.max(min, value));
  }

  function clampOriginToViewport(nextOrigin) {
    const minOriginX = PAN_EDGE_MARGIN_PX;
    const maxOriginX = VIEW_W - PAN_EDGE_MARGIN_PX;
    const minOriginY = PAN_EDGE_MARGIN_PX;
    const maxOriginY = VIEW_H - PAN_EDGE_MARGIN_PX;

    return {
      x: clampToRange(nextOrigin.x, minOriginX, maxOriginX),
      y: clampToRange(nextOrigin.y, minOriginY, maxOriginY)
    };
  }

  origin = clampOriginToViewport(origin);

  function getBoundingBox() {
    return {
      xMin: (0 - origin.x) / scale,
      xMax: (VIEW_W - origin.x) / scale,
      tMin: (origin.y - VIEW_H) / scale,
      tMax: (origin.y - 0) / scale
    };
  }

  // Clip the line through p with direction d (display coordinates) to the view
  function clipLine(p, d) {
    const { xMin, xMax, tMin, tMax } = getBoundingBox();
    let sMin = -Infinity;
    let sMax = Infinity;
    for (const [pc, dc, lo, hi] of [[p.x, d.x, xMin, xMax], [p.t, d.t, tMin, tMax]]) {
      if (Math.abs(dc) < 1e-12) {
        if (pc < lo || pc > hi) return null;
        continue;
      }
      let a = (lo - pc) / dc;
      let b = (hi - pc) / dc;
      if (a > b) [a, b] = [b, a];
      sMin = Math.max(sMin, a);
      sMax = Math.min(sMax, b);
    }
    if (sMin > sMax) return null;
    return [
      { x: p.x + sMin * d.x, t: p.t + sMin * d.t },
      { x: p.x + sMax * d.x, t: p.t + sMax * d.t }
    ];
  }

  function strokeLine(p, d) {
    const segment = clipLine(p, d);
    if (!segment) return null;
    const a = toCanvasCoords(segment[0].x, segment[0].t);
    const b = toCanvasCoords(segment[1].x, segment[1].t);
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
    return segment;
  }

  // Range of whole-number coordinate values of a frame (moving at w relative
  // to the display) that cross the visible box
  function frameCoordinateRange(w, axis) {
    const { xMin, xMax, tMin, tMax } = getBoundingBox();
    const values = [[xMin, tMin], [xMin, tMax], [xMax, tMin], [xMax, tMax]].map(([x, t]) => {
      const p = boost({ x, t }, w);
      return axis === "x" ? p.x : p.t;
    });
    return [Math.ceil(Math.min(...values)), Math.floor(Math.max(...values))];
  }

  function drawFrameGrid(w, color, dash) {
    const gamma = gammaOf(w);
    ctx.strokeStyle = color;
    ctx.lineWidth = 1;
    ctx.setLineDash(dash);

    // Lines of constant x_F = n, then of constant t_F = n
    const [xLo, xHi] = frameCoordinateRange(w, "x");
    for (let n = xLo; n <= xHi; n++) {
      strokeLine({ x: n / gamma, t: 0 }, { x: w, t: 1 });
    }
    const [tLo, tHi] = frameCoordinateRange(w, "t");
    for (let n = tLo; n <= tHi; n++) {
      strokeLine({ x: 0, t: n / gamma }, { x: 1, t: w });
    }

    ctx.setLineDash([]);
  }

  function drawFrameAxes(frame) {
    const { w, axisColor, lineWidth, names, labelShift } = frame;
    ctx.strokeStyle = axisColor;
    ctx.lineWidth = lineWidth;
    const tSegment = strokeLine({ x: 0, t: 0 }, { x: w, t: 1 });
    const xSegment = strokeLine({ x: 0, t: 0 }, { x: 1, t: w });

    ctx.fillStyle = axisColor;
    ctx.font = `16px ${CANVAS_FONT}`;
    ctx.textAlign = "start";
    ctx.textBaseline = "alphabetic";
    if (tSegment) {
      const end = tSegment[0].t > tSegment[1].t ? tSegment[0] : tSegment[1];
      const c = toCanvasCoords(end.x, end.t);
      ctx.fillText(names.t, Math.min(c.x + 10 + labelShift, VIEW_W - ctx.measureText(names.t).width - 6), c.y + 20);
    }
    if (xSegment) {
      const end = xSegment[0].x > xSegment[1].x ? xSegment[0] : xSegment[1];
      const c = toCanvasCoords(end.x, end.t);
      ctx.fillText(names.x, c.x - 20, c.y - 10 - labelShift);
    }
  }

  // Whether a tick's number, centered at (lx, ly) from the tick before the axis turns it, is wholly in the view:
  // half a number at the edge can read as another one, such as −5 as 5
  function tickLabelFits(cp, lx, ly, angle, halfWidth) {
    const x = cp.x + lx * Math.cos(angle) + ly * Math.sin(angle);
    const y = cp.y - lx * Math.sin(angle) + ly * Math.cos(angle);
    return x - halfWidth >= 1 && x + halfWidth <= VIEW_W - 1 && y >= 7 && y <= VIEW_H - 7;
  }

  function drawFrameTicks(frame) {
    const { w, tickColor, tickFont, tickMarks } = frame;
    const gamma = gammaOf(w);
    const { xMin, xMax, tMin, tMax } = getBoundingBox();
    const axisAngle = Math.atan(w);
    const tickLen = 5;
    const inView = p => p.x >= xMin - 0.5 && p.x <= xMax + 0.5 && p.t >= tMin - 0.5 && p.t <= tMax + 0.5;

    ctx.fillStyle = tickColor;
    ctx.strokeStyle = tickColor;
    ctx.font = tickFont;
    ctx.lineWidth = 1.5;

    for (let n = -40; n <= 40; n++) {
      if (n === 0) continue;
      const halfWidth = ctx.measureText(n).width / 2;

      // t_F axis tick (x_F = 0, t_F = n)
      const tTick = { x: w * n * gamma, t: n * gamma };
      if (inView(tTick)) {
        const cp = toCanvasCoords(tTick.x, tTick.t);
        ctx.save();
        ctx.translate(cp.x, cp.y);
        ctx.rotate(-axisAngle);
        if (tickMarks) {
          ctx.beginPath();
          ctx.moveTo(-tickLen, 0);
          ctx.lineTo(tickLen, 0);
          ctx.stroke();
        }
        ctx.textAlign = "right";
        ctx.textBaseline = "middle";
        if (tickLabelFits(cp, -tickLen - 3 - halfWidth, 0, axisAngle, halfWidth)) ctx.fillText(n, -tickLen - 3, 0);
        ctx.restore();
      }

      // x_F axis tick (t_F = 0, x_F = n)
      const xTick = { x: n * gamma, t: w * n * gamma };
      if (inView(xTick)) {
        const cp = toCanvasCoords(xTick.x, xTick.t);
        ctx.save();
        ctx.translate(cp.x, cp.y);
        ctx.rotate(-axisAngle);
        if (tickMarks) {
          ctx.beginPath();
          ctx.moveTo(0, -tickLen);
          ctx.lineTo(0, tickLen);
          ctx.stroke();
        }
        ctx.textAlign = "center";
        ctx.textBaseline = "top";
        if (tickLabelFits(cp, 0, tickLen + 8, axisAngle, halfWidth)) ctx.fillText(n, 0, tickLen + 2);
        ctx.restore();
      }
    }

    ctx.textAlign = "start";
    ctx.textBaseline = "alphabetic";
  }

  function drawRoundedRect(x, y, width, height, radius) {
    const r = Math.min(radius, width / 2, height / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + width - r, y);
    ctx.arcTo(x + width, y, x + width, y + r, r);
    ctx.lineTo(x + width, y + height - r);
    ctx.arcTo(x + width, y + height, x + width - r, y + height, r);
    ctx.lineTo(x + r, y + height);
    ctx.arcTo(x, y + height, x, y + height - r, r);
    ctx.lineTo(x, y + r);
    ctx.arcTo(x, y, x + r, y, r);
    ctx.closePath();
  }

  function parseRgbColor(colorValue) {
    const value = colorValue.trim();
    const hexMatch = value.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
    if (hexMatch) {
      let hex = hexMatch[1];
      if (hex.length === 3) {
        hex = hex.split("").map(ch => ch + ch).join("");
      }
      return {
        r: parseInt(hex.slice(0, 2), 16),
        g: parseInt(hex.slice(2, 4), 16),
        b: parseInt(hex.slice(4, 6), 16)
      };
    }
    const rgbMatch = value.match(/^rgba?\((\d+),\s*(\d+),\s*(\d+)/i);
    if (rgbMatch) {
      return {
        r: parseInt(rgbMatch[1], 10),
        g: parseInt(rgbMatch[2], 10),
        b: parseInt(rgbMatch[3], 10)
      };
    }
    return null;
  }

  function getReadableTextColor(backgroundColor) {
    const rgb = parseRgbColor(backgroundColor);
    if (!rgb) return "#ffffff";
    const luminance = (0.299 * rgb.r + 0.587 * rgb.g + 0.114 * rgb.b) / 255;
    return luminance > 0.62 ? "#111827" : "#ffffff";
  }

  // Room already taken by events, labels and pills, so later labels can step aside
  let labelBoxes = [];
  // Pills drawn this frame, so the guide can point at them
  let drawnPills = [];
  const LABEL_GAP = 4;

  function reserveBox(left, top, width, height) {
    labelBoxes.push({ left, top, right: left + width, bottom: top + height });
  }

  function boxIsFree(left, top, width, height) {
    return labelBoxes.every(b => left + width + LABEL_GAP <= b.left || left >= b.right + LABEL_GAP
      || top + height + LABEL_GAP <= b.top || top >= b.bottom + LABEL_GAP);
  }

  function drawPillLabel({ text, x, y, background, textColor = null, align = "center", baseline = "middle", avoid = true }) {
    const font = `bold 12px ${CANVAS_FONT}`;
    const padX = 8;
    const padY = 4;
    const margin = 4;
    const isDarkTheme = document.documentElement.getAttribute("data-theme") === "dark";
    const resolvedTextColor = textColor || (isDarkTheme ? "#000000" : getReadableTextColor(background));

    ctx.save();
    ctx.font = font;
    const textMetrics = ctx.measureText(text);
    const textWidth = textMetrics.width;
    const measuredHeight = (textMetrics.actualBoundingBoxAscent || 0) + (textMetrics.actualBoundingBoxDescent || 0);
    const textHeight = measuredHeight > 0 ? measuredHeight : 12;
    const pillWidth = textWidth + padX * 2;
    const pillHeight = textHeight + padY * 2;

    let left = x;
    if (align === "center") left -= pillWidth / 2;
    if (align === "right") left -= pillWidth;

    let top = y;
    if (baseline === "middle") top -= pillHeight / 2;
    if (baseline === "bottom" || baseline === "alphabetic") top -= pillHeight;

    const clampLeft = value => Math.max(margin, Math.min(VIEW_W - pillWidth - margin, value));
    const clampTop = value => Math.max(margin, Math.min(VIEW_H - pillHeight - margin, value));
    left = clampLeft(left);
    top = clampTop(top);

    // Step aside, up or down first, when the spot is taken
    if (avoid) {
      const step = pillHeight + LABEL_GAP;
      const shifts = [[0, 0], [0, -step], [0, step], [0, -2 * step], [0, 2 * step],
        [pillWidth / 2 + LABEL_GAP, 0], [-pillWidth / 2 - LABEL_GAP, 0]];
      const spot = shifts
        .map(([dx, dy]) => [clampLeft(left + dx), clampTop(top + dy)])
        .find(([l, t]) => boxIsFree(l, t, pillWidth, pillHeight));
      if (spot) [left, top] = spot;
    }
    reserveBox(left, top, pillWidth, pillHeight);
    drawnPills.push({ text, left, top, width: pillWidth, height: pillHeight });

    drawRoundedRect(left, top, pillWidth, pillHeight, pillHeight / 2);
    ctx.fillStyle = background;
    ctx.fill();

    ctx.fillStyle = resolvedTextColor;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, left + pillWidth / 2, top + pillHeight / 2 + 0.5);
    ctx.restore();
  }

  function drawWorldline(u, pills) {
    const uDisplay = velocityInFrame(u, viewVelocity());
    const color = getCssVar('--velocity-line-u');
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    const segment = strokeLine({ x: 0, t: 0 }, { x: uDisplay, t: 1 });
    if (!segment) return;

    // Ticks of the clock's own (proper) time, every whole unit
    const clockOnMovingAxis = axesShown !== "S" && Math.abs(u - getSpeed()) < 1e-9;
    const along = Math.hypot(uDisplay, 1);
    const nx = 1 / along;
    const ny = uDisplay / along;
    ctx.save();
    ctx.lineWidth = 2;
    ctx.fillStyle = color;
    ctx.font = `bold 11px ${CANVAS_MONO}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (let n = -40; n <= 40; n++) {
      if (n === 0) continue;
      const d = toDisplay(clockTick(u, n));
      const c = toCanvasCoords(d.x, d.t);
      if (c.x < -10 || c.x > VIEW_W + 10 || c.y < -10 || c.y > VIEW_H + 10) continue;
      ctx.beginPath();
      ctx.moveTo(c.x - 6 * nx, c.y - 6 * ny);
      ctx.lineTo(c.x + 6 * nx, c.y + 6 * ny);
      ctx.stroke();
      // A clock at rest in S′ ticks on the t′ axis, which already has these numbers
      if (!clockOnMovingAxis) ctx.fillText(String(n), c.x - 15 * nx, c.y - 15 * ny);
    }
    ctx.restore();

    const [low, high] = segment[0].t < segment[1].t ? segment : [segment[1], segment[0]];
    const s = 0.7;
    const labelPoint = toCanvasCoords(low.x + s * (high.x - low.x), low.t + s * (high.t - low.t));
    const uPrime = velocityInFrame(u, getSpeed());
    pills.push({
      text: `u = ${u.toFixed(2)}c  ·  u′ = ${speedText(uPrime)}c`,
      x: labelPoint.x + 12,
      y: labelPoint.y,
      background: color,
      textColor: "#111827",
      align: "left",
      baseline: "middle"
    });
  }

  // Guide lines from the selected event to the axes of one frame, drawn
  // parallel to that frame's other axis
  function drawFrameProjections(evtDisplay, frame, pills) {
    const { w, projectionColor, names, coords, xPillAbove } = frame;
    const cp = toCanvasCoords(evtDisplay.x, evtDisplay.t);
    const k = 1 - w * w;

    // Along (w, 1) to the x_F axis, t = w x
    const s1 = (w * evtDisplay.x - evtDisplay.t) / k;
    const hitX = toCanvasCoords(evtDisplay.x + w * s1, evtDisplay.t + s1);
    // Along (1, w) to the t_F axis, x = w t
    const s2 = (w * evtDisplay.t - evtDisplay.x) / k;
    const hitT = toCanvasCoords(evtDisplay.x + s2, evtDisplay.t + w * s2);

    ctx.strokeStyle = projectionColor;
    ctx.lineWidth = 1.5;
    ctx.setLineDash([6, 4]);
    for (const hit of [hitX, hitT]) {
      ctx.beginPath();
      ctx.moveTo(cp.x, cp.y);
      ctx.lineTo(hit.x, hit.y);
      ctx.stroke();
    }
    ctx.setLineDash([]);

    // Put each pill on the side of its axis away from the event
    let above = xPillAbove;
    if (above && cp.y < hitX.y) above = false;
    if (!above && cp.y > hitX.y) above = true;
    const tPillRight = cp.x < hitT.x;
    pills.push({
      text: `${names.x}=${formatCoord(coords.x)}`,
      x: hitX.x,
      y: above ? hitX.y - 14 : hitX.y + 16,
      background: projectionColor,
      align: "center",
      baseline: above ? "bottom" : "middle",
      priority: 0
    });
    pills.push({
      text: `${names.t}=${formatCoord(coords.t)}`,
      x: tPillRight ? hitT.x + 14 : hitT.x - 14,
      y: hitT.y,
      background: projectionColor,
      align: tPillRight ? "left" : "right",
      baseline: "middle",
      priority: 0
    });
  }

  function drawLightCone() {
    ctx.strokeStyle = getCssVar('--light-cone');
    ctx.lineWidth = 1;
    ctx.setLineDash([5, 5]);
    const cones = [strokeLine({ x: 0, t: 0 }, { x: 1, t: 1 }), strokeLine({ x: 0, t: 0 }, { x: 1, t: -1 })];
    ctx.setLineDash([]);

    // Name the light lines near the top of the view
    ctx.save();
    ctx.fillStyle = getCssVar('--light-cone');
    ctx.font = `italic 12px ${CANVAS_FONT}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "bottom";
    cones.forEach(segment => {
      if (!segment) return;
      const top = segment[0].t > segment[1].t ? segment[0] : segment[1];
      const bottom = segment[0].t > segment[1].t ? segment[1] : segment[0];
      const along = 0.88;
      const p = toCanvasCoords(bottom.x + along * (top.x - bottom.x), bottom.t + along * (top.t - bottom.t));
      const slope = Math.sign((top.x - bottom.x) * (top.t - bottom.t)) || 1;
      reserveBox(p.x - 18, p.y - 18, 36, 36);
      ctx.translate(p.x, p.y);
      ctx.rotate(-slope * Math.PI / 4);
      ctx.fillText("light", 0, -3);
      ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    });
    ctx.restore();
  }

  function drawEvent(p) {
    const d = toDisplay(p);
    const cp = toCanvasCoords(d.x, d.t);

    if (selection.includes(p)) {
      ctx.strokeStyle = getCssVar('--event');
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(cp.x, cp.y, EVENT_RADIUS + 5, 0, 2 * Math.PI);
      ctx.stroke();
    }

    ctx.beginPath();
    ctx.arc(cp.x, cp.y, EVENT_RADIUS, 0, 2 * Math.PI);
    ctx.fillStyle = getCssVar('--event');
    ctx.fill();
    ctx.strokeStyle = getCssVar('--canvas-bg');
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = getCssVar('--axis-rest');
    ctx.font = `bold 14px ${CANVAS_FONT}`;
    ctx.textAlign = "start";
    ctx.textBaseline = "alphabetic";
    ctx.fillText(p.label, cp.x + EVENT_RADIUS + 6, cp.y - EVENT_RADIUS - 4);
    const ring = EVENT_RADIUS + 6;
    reserveBox(cp.x - ring, cp.y - ring, 2 * ring, 2 * ring);
    reserveBox(cp.x + EVENT_RADIUS + 4, cp.y - EVENT_RADIUS - 18, ctx.measureText(p.label).width + 4, 18);
  }

  function withAlpha(color, alpha) {
    const rgb = parseRgbColor(color);
    return rgb ? `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${alpha})` : color;
  }

  // Hyperbolas t² − x² = ±n²: the same set of points in every frame, so
  // drawn straight in display coordinates. They cross each frame's axes at
  // its whole-number ticks and share the light lines as asymptotes.
  function drawHyperbolas() {
    const { xMin, xMax, tMin, tMax } = getBoundingBox();
    const reach = Math.ceil(Math.hypot(Math.max(-xMin, xMax), Math.max(-tMin, tMax)));
    ctx.save();
    ctx.strokeStyle = withAlpha(getCssVar('--light-cone'), 0.75);
    ctx.lineWidth = 1;
    const branches = [
      (a, b) => ({ x: a, t: b }),
      (a, b) => ({ x: a, t: -b }),
      (a, b) => ({ x: b, t: a }),
      (a, b) => ({ x: -b, t: a })
    ];
    for (let n = 1; n <= reach; n++) {
      const etaMax = Math.acosh(Math.max(1, (reach + 1) / n)) + 0.2;
      const steps = 120;
      for (const branch of branches) {
        ctx.beginPath();
        for (let k = 0; k <= steps; k++) {
          const eta = -etaMax + (2 * etaMax * k) / steps;
          const pt = branch(n * Math.sinh(eta), n * Math.cosh(eta));
          const c = toCanvasCoords(pt.x, pt.t);
          if (k === 0) ctx.moveTo(c.x, c.y);
          else ctx.lineTo(c.x, c.y);
        }
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  // ---- Now lines (lines of simultaneity) ----

  let nowTau = 2;
  let nowLineSegments = [];
  let nowPlaying = null;

  function drawNowLines(v, displayV, pills) {
    nowLineSegments = [];
    const lines = [
      { key: "S", frameV: 0, color: getCssVar('--event-rest'), name: "t" },
      { key: "Sp", frameV: v, color: getCssVar('--axis-moving'), name: "t′" }
    ];
    ctx.save();
    ctx.lineWidth = 2.5;
    ctx.setLineDash([10, 6]);
    lines.forEach(line => {
      const p = toDisplay(frameToS({ x: 0, t: nowTau }, line.frameV));
      ctx.strokeStyle = line.color;
      const segment = strokeLine(p, { x: 1, t: velocityInFrame(line.frameV, displayV) });
      if (!segment) return;
      const a = toCanvasCoords(segment[0].x, segment[0].t);
      const b = toCanvasCoords(segment[1].x, segment[1].t);
      nowLineSegments.push({ key: line.key, a, b });
      const right = a.x > b.x ? a : b;
      pills.push({
        text: `${line.name} = ${formatCoord(nowTau)}`,
        x: right.x - 8,
        y: right.y + (line.key === "S" ? 14 : -14),
        background: line.color,
        align: "right",
        baseline: "middle"
      });
    });
    ctx.restore();
  }

  function distanceToSegment(px, py, a, b) {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const lengthSq = dx * dx + dy * dy || 1;
    const k = Math.max(0, Math.min(1, ((px - a.x) * dx + (py - a.y) * dy) / lengthSq));
    return Math.hypot(px - (a.x + k * dx), py - (a.y + k * dy));
  }

  function findNowLineAt(cx, cy, radius) {
    if (!simultaneityToggle.checked) return null;
    let best = null;
    let bestDistance = radius;
    nowLineSegments.forEach(segment => {
      const d = distanceToSegment(cx, cy, segment.a, segment.b);
      if (d < bestDistance) {
        best = segment.key;
        bestDistance = d;
      }
    });
    return best;
  }

  // ---- Rod at rest in S′ ----

  const ROD_MIN = 0.5;
  const ROD_MAX = 6;

  function getRodLength() {
    const value = parseFloat(rodInput.value);
    return Number.isFinite(value) ? Math.min(ROD_MAX, Math.max(ROD_MIN, value)) : 2;
  }

  function drawRod(v, pills) {
    const L0 = getRodLength();
    const color = getCssVar('--axis-moving');
    const FAR = 80;
    const corner = (xp, tp) => {
      const d = toDisplay(frameToS({ x: xp, t: tp }, v));
      return toCanvasCoords(d.x, d.t);
    };
    const quad = [corner(0, -FAR), corner(L0, -FAR), corner(L0, FAR), corner(0, FAR)];

    ctx.save();
    ctx.beginPath();
    quad.forEach((c, i) => (i ? ctx.lineTo(c.x, c.y) : ctx.moveTo(c.x, c.y)));
    ctx.closePath();
    ctx.fillStyle = withAlpha(color, 0.13);
    ctx.fill();
    ctx.strokeStyle = withAlpha(color, 0.8);
    ctx.lineWidth = 1.5;
    for (const [a, b] of [[quad[0], quad[3]], [quad[1], quad[2]]]) {
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }

    // Each frame measures the rod between its ends at one moment of its own:
    // along its now line, or t = 0 and t′ = 0 while the now lines are off
    const rod = rodMeasures(L0, v, simultaneityToggle.checked ? nowTau : 0);
    const measures = [
      { ...rod.inS, color: getCssVar('--event-rest'), text: `L = ${formatCoord(rod.L)}`, below: true },
      { ...rod.inSp, color, text: `L₀ = ${formatCoord(L0)}`, below: false }
    ];
    ctx.lineWidth = 5;
    ctx.lineCap = "round";
    measures.forEach(m => {
      const a = toDisplay(m.from);
      const b = toDisplay(m.to);
      const ca = toCanvasCoords(a.x, a.t);
      const cb = toCanvasCoords(b.x, b.t);
      ctx.strokeStyle = m.color;
      ctx.beginPath();
      ctx.moveTo(ca.x, ca.y);
      ctx.lineTo(cb.x, cb.y);
      ctx.stroke();
      pills.push({
        text: m.text,
        x: (ca.x + cb.x) / 2,
        y: (ca.y + cb.y) / 2 + (m.below ? 18 : -18),
        background: m.color,
        align: "center",
        baseline: "middle"
      });
    });
    ctx.restore();
  }

  // Dashed link between the two selected events
  function drawPairLink() {
    const [a, b] = selection;
    if (!a || !b || !events.includes(a) || !events.includes(b)) return;
    const da = toDisplay(a);
    const db = toDisplay(b);
    const ca = toCanvasCoords(da.x, da.t);
    const cb = toCanvasCoords(db.x, db.t);
    ctx.save();
    ctx.strokeStyle = getCssVar('--event');
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(ca.x, ca.y);
    ctx.lineTo(cb.x, cb.y);
    ctx.stroke();
    ctx.restore();
  }

  function updatePairPanel(v) {
    const [a, b] = selection;
    const show = Boolean(a && b && events.includes(a) && events.includes(b));
    if (pairPanel.hidden === show) {
      pairPanel.hidden = !show;
      syncControlPanelHeight();
    }
    if (!show) return;
    const m = pairMeasure(a, b, v);
    const fmt = value => formatCoord(value).replace("-", "−");
    pairCells.title.textContent = `${a.label} → ${b.label}`;
    pairCells.dx.textContent = fmt(m.dx);
    pairCells.dt.textContent = fmt(m.dt);
    pairCells.dxp.textContent = fmt(m.dxp);
    pairCells.dtp.textContent = fmt(m.dtp);
    pairCells.s2.textContent = fmt(m.kind === "lightlike" ? 0 : m.s2);
    pairCells.cls.textContent = m.kind;
    pairCells.properLabel.textContent = m.kind === "spacelike" ? "Proper distance" : "Proper time";
    pairCells.proper.textContent = formatCoord(m.proper);
    pairCells.order.hidden = !m.orderReverses;
  }

  function updateViewRapidity(now) {
    const target = viewFrame === "Sp" ? Math.atanh(getSpeed()) : 0;
    if (!viewAnimation) {
      viewRapidity = target;
      return;
    }
    const progress = Math.min(1, (now - viewAnimation.start) / VIEW_ANIMATION_MS);
    const eased = progress < 0.5 ? 2 * progress * progress : 1 - Math.pow(-2 * progress + 2, 2) / 2;
    viewRapidity = viewAnimation.from + (target - viewAnimation.from) * eased;
    if (progress >= 1) {
      viewAnimation = null;
      viewRapidity = target;
    }
  }

  function animateView() {
    draw();
    viewAnimationFrame = viewAnimation ? requestAnimationFrame(animateView) : null;
  }

  function setViewFrame(frame) {
    if (frame === viewFrame) return;
    viewFrame = frame;
    Object.entries(viewButtons).forEach(([key, button]) => {
      button.setAttribute("aria-pressed", String(key === frame));
    });
    if (reducedMotion.matches) {
      viewAnimation = null;
      draw();
      return;
    }
    viewAnimation = { from: viewRapidity, start: performance.now() };
    if (viewAnimationFrame === null) {
      viewAnimationFrame = requestAnimationFrame(animateView);
    }
  }

  window.addEventListener('panphy:theme-change', () => draw());
  // Redraw once the page fonts have loaded, so canvas labels use them.
  if (document.fonts) document.fonts.ready.then(() => draw());

  let shownReadouts = '';
  PanPhyMath.onMathReady(() => draw());
  function draw() {
    updateViewRapidity(performance.now());

    const v = getSpeed();
    const u = getObjectVelocity();
    const displayV = viewVelocity();
    // Readout labels are typeset math; values stay plain. Rebuilt only when they change.
    const gammaText = gammaOf(v).toFixed(3);
    const uPrimeText = speedText(velocityInFrame(u, v)).replace('-', '−');
    const rodText = formatCoord(getRodLength() / gammaOf(v));
    const readoutKey = `${gammaText}|${uPrimeText}|${rodText}|${PanPhyMath.ready()}`;
    if (readoutKey !== shownReadouts) {
      shownReadouts = readoutKey;
      gammaValue.innerHTML = `${PanPhyMath.mathHtml('\\(\\gamma\\)', 'γ')} = ${gammaText}`;
      uPrimeValue.innerHTML = `${PanPhyMath.mathHtml("\\(u'\\)", 'u′')} = ${uPrimeText}c`;
      rodLengthValue.innerHTML = `${PanPhyMath.mathHtml('\\(L\\)', 'L')} = ${rodText}`;
    }
    clockControls.hidden = !velocityToggle.checked;
    rodControls.hidden = !rodToggle.checked;
    nowRow.hidden = !simultaneityToggle.checked;
    if (!simultaneityToggle.checked) stopNowPlay();

    ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    ctx.clearRect(0, 0, VIEW_W, VIEW_H);
    labelBoxes = [];
    drawnPills = [];
    const projectionPills = [];
    const framesAligned = isAligned(v);

    // Both frames, described by their velocity relative to the display frame
    const restFrame = {
      key: "S",
      w: velocityInFrame(0, displayV),
      axisColor: getCssVar('--axis-rest'),
      lineWidth: 2,
      gridColor: getCssVar('--grid-rest'),
      gridDash: [5, 5],
      tickColor: getCssVar('--text-secondary'),
      tickFont: `12px ${CANVAS_MONO}`,
      tickMarks: false,
      names: { x: "x", t: "t" },
      labelShift: 0,
      projectionColor: getCssVar('--event-rest'),
      xPillAbove: false,
      showAxes: axesShown !== "Sp",
      showGrid: axesShown !== "Sp"
    };
    const movingFrame = {
      key: "Sp",
      w: velocityInFrame(v, displayV),
      axisColor: getCssVar('--axis-moving'),
      lineWidth: 1.5,
      gridColor: getCssVar('--grid-moving'),
      gridDash: [2, 4],
      tickColor: getCssVar('--axis-moving'),
      tickFont: `12px ${CANVAS_MONO}`,
      tickMarks: true,
      names: { x: "x′", t: "t′" },
      labelShift: framesAligned ? 16 : 0,
      projectionColor: getCssVar('--axis-moving'),
      xPillAbove: true,
      showAxes: axesShown !== "S",
      showGrid: axesShown === "Sp"
    };
    // The frame the diagram is drawn in goes on top
    const frames = viewFrame === "S" ? [movingFrame, restFrame] : [restFrame, movingFrame];

    frames.forEach(frame => {
      if (frame.showGrid) drawFrameGrid(frame.w, frame.gridColor, frame.gridDash);
    });

    if (hyperbolaToggle.checked) drawHyperbolas();
    if (rodToggle.checked) drawRod(v, projectionPills);

    frames.forEach(frame => {
      if (!frame.showAxes) return;
      drawFrameAxes(frame);
      // When the frames coincide, only the viewed frame's numbers are drawn
      if (frame.key === viewFrame || !framesAligned) drawFrameTicks(frame);
    });

    if (velocityToggle.checked) {
      drawWorldline(u, projectionPills);
    }

    drawLightCone();

    if (simultaneityToggle.checked) drawNowLines(v, displayV, projectionPills);
    else nowLineSegments = [];

    const primary = primarySelection();
    if (primary) {
      const evtDisplay = toDisplay(primary);
      restFrame.coords = primary;
      movingFrame.coords = boost(primary, v);
      frames.forEach(frame => {
        if (!frame.showAxes) return;
        if (frame.key !== viewFrame && framesAligned) return;
        drawFrameProjections(evtDisplay, frame, projectionPills);
      });
    }

    drawPairLink();
    events.forEach(drawEvent);

    // Prompt the next click while a selection is waiting for one
    const verb = coarsePointer.matches ? "Tap" : "Click";
    const selectedCount = selection.filter(p => events.includes(p)).length;
    const projectionHint = !events.length ? null
      : selectedCount === 0 ? `${verb} an event to select it`
      : selectedCount === 1 && events.length > 1 ? `${verb} a second event to measure the pair`
      : null;
    if (projectionHint) {
      drawPillLabel({
        text: projectionHint,
        x: 12,
        y: 12,
        background: getCssVar('--table-header-bg'),
        textColor: getCssVar('--text-main'),
        align: "left",
        baseline: "top",
        avoid: false
      });
    }

    // Projection pills mark exact axis crossings, so they are placed first
    projectionPills
      .sort((a, b) => (a.priority ?? 1) - (b.priority ?? 1))
      .forEach(drawPillLabel);

    updateEventTable();
    updatePairPanel(v);
  }

  // Make draw globally accessible for theme toggle
  window.draw = draw;

  // ---- Event coordinates table ----

  const COORD_FIELDS = [
    { key: "x", name: "x", frame: "S" },
    { key: "t", name: "t", frame: "S" },
    { key: "xp", name: "x′", frame: "S′" },
    { key: "tp", name: "t′", frame: "S′" }
  ];

  function formatCoord(value) {
    const text = value.toFixed(2);
    return text === "-0.00" ? "0.00" : text;
  }

  function eventCoordValue(p, key) {
    if (key === "x" || key === "t") return p[key];
    const primed = boost(p, getSpeed());
    return key === "xp" ? primed.x : primed.t;
  }

  const MAX_EVENTS = 15;

  function renderEventTable() {
    addEventBtn.disabled = events.length >= MAX_EVENTS;
    addEventBtn.title = addEventBtn.disabled ? `The diagram holds up to ${MAX_EVENTS} events` : "";
    const rows = events.length
      ? events.map(p => `
        <tr data-label="${p.label}">
          <td class="event-label">${p.label}</td>
          ${COORD_FIELDS.map(f => `<td><input class="coord-input${f.frame === "S′" ? " frame-sp" : ""}" type="number" step="0.1" data-field="${f.key}" aria-label="${f.name} of event ${p.label} in frame ${f.frame}"></td>`).join("")}
          <td class="row-actions"><button type="button" class="remove-event-btn" aria-label="Remove event ${p.label}" title="Remove event ${p.label}">×</button></td>
        </tr>`).join("")
      : `<tr><td colspan="6" class="empty-row">No events. Use Add Event.</td></tr>`;

    coordinatesDiv.innerHTML = `
      <div class="coordinates-table-scroll">
        <table${events.length ? ' title="Type a coordinate to move an event exactly"' : ""}>
          <thead>
            <tr>
              <th rowspan="2">Event</th>
              <th colspan="2">Frame S</th>
              <th colspan="2" class="frame-sp">Frame S′</th>
              <th rowspan="2" class="row-actions"><span class="visually-hidden">Remove</span></th>
            </tr>
            <tr>
              <th>x</th>
              <th>t</th>
              <th class="frame-sp">x′</th>
              <th class="frame-sp">t′</th>
            </tr>
          </thead>
          <tbody>${rows}</tbody>
        </table>
      </div>
    `;
    updateEventTable();
  }

  function updateEventTable() {
    coordinatesDiv.querySelectorAll("tr[data-label]").forEach(row => {
      const p = events.find(e => e.label === row.dataset.label);
      if (!p) return;
      row.classList.toggle("selected", selection.includes(p));
      row.querySelectorAll(".coord-input").forEach(input => {
        if (input === document.activeElement) return;
        input.value = formatCoord(eventCoordValue(p, input.dataset.field));
      });
    });
  }

  function eventForInput(input) {
    const row = input.closest("tr[data-label]");
    return row ? events.find(e => e.label === row.dataset.label) : null;
  }

  function setEventCoord(p, key, value) {
    value = Math.max(-COORD_LIMIT, Math.min(COORD_LIMIT, value));
    if (key === "x" || key === "t") {
      p[key] = value;
      return;
    }
    const v = getSpeed();
    const primed = boost(p, v);
    primed[key === "xp" ? "x" : "t"] = value;
    const rest = boost(primed, -v);
    p.x = rest.x;
    p.t = rest.t;
  }

  coordinatesDiv.addEventListener("input", e => {
    const input = e.target.closest(".coord-input");
    if (!input) return;
    const p = eventForInput(input);
    const value = parseFloat(input.value);
    if (!p || !Number.isFinite(value)) return;
    setEventCoord(p, input.dataset.field, value);
    draw();
  });

  coordinatesDiv.addEventListener("change", e => {
    const input = e.target.closest(".coord-input");
    const p = input && eventForInput(input);
    if (!p) return;
    input.value = formatCoord(eventCoordValue(p, input.dataset.field));
  });

  coordinatesDiv.addEventListener("focusin", e => {
    const input = e.target.closest(".coord-input");
    const p = input && eventForInput(input);
    if (p && focusSelection(p)) draw();
  });

  // ---- Canvas interaction (in display coordinates) ----

  function findEventAt(cx, cy, radius) {
    for (let i = events.length - 1; i >= 0; i--) {
      const d = toDisplay(events[i]);
      const cp = toCanvasCoords(d.x, d.t);
      if (Math.hypot(cx - cp.x, cy - cp.y) < radius) return events[i];
    }
    return null;
  }

  // A drag that runs past the edge keeps the event in view, where it can be picked up again
  function moveEventToCanvasPoint(p, cx, cy) {
    const display = toMinkowskiCoords(clampToRange(cx, 0, VIEW_W), clampToRange(cy, 0, VIEW_H));
    // Snap to whole numbers of the frame the diagram is drawn in
    const rest = fromDisplay({ x: snapToGrid(display.x), t: snapToGrid(display.t) });
    p.x = rest.x;
    p.t = rest.t;
  }

  // A mouse drag goes on when the pointer leaves the diagram
  canvas.addEventListener("pointerdown", e => {
    if (e.pointerType === "mouse" && e.button === 0) canvas.setPointerCapture(e.pointerId);
  });

  canvas.addEventListener("mousedown", e => {
    if (e.button !== 0) return;
    didDrag = false;
    const { x: mx, y: my } = clientToCanvas(e.clientX, e.clientY);
    mouseDownPos.x = mx;
    mouseDownPos.y = my;

    draggingEvent = findEventAt(mx, my, MOUSE_HIT_RADIUS);
    draggingNow = draggingEvent ? null : findNowLineAt(mx, my, 8);
    if (draggingNow) stopNowPlay();
    if (!draggingEvent && !draggingNow) {
      draggingCanvas = true;
      canvasDragStart.x = mx;
      canvasDragStart.y = my;
      originStart.x = origin.x;
      originStart.y = origin.y;
    }
  });

  canvas.addEventListener("mousemove", e => {
    const { x: mx, y: my } = clientToCanvas(e.clientX, e.clientY);

    if (!(e.buttons & 1)) {
      // Hover: show what a drag here would move
      canvas.style.cursor = findEventAt(mx, my, MOUSE_HIT_RADIUS) ? "pointer"
        : findNowLineAt(mx, my, 8) ? "ns-resize" : "grab";
      return;
    }

    if (!didDrag) {
      const dx = mx - mouseDownPos.x, dy = my - mouseDownPos.y;
      if (dx * dx + dy * dy < DRAG_THRESHOLD * DRAG_THRESHOLD) return;
      didDrag = true;
    }

    if (draggingEvent) {
      moveEventToCanvasPoint(draggingEvent, mx, my);
      draw();
    } else if (draggingNow) {
      moveNowLineToCanvasPoint(draggingNow, mx, my);
    } else if (draggingCanvas) {
      const nextOrigin = {
        x: originStart.x + (mx - canvasDragStart.x),
        y: originStart.y + (my - canvasDragStart.y)
      };
      origin = clampOriginToViewport(nextOrigin);
      draw();
    }
  });

  canvas.addEventListener("mouseup", e => {
    if (e.button !== 0) return;
    if (!didDrag) {
      if (draggingEvent) {
        toggleSelection(draggingEvent);
      } else if (!draggingNow) {
        selection = [];
      }
      draw();
    }
    draggingEvent = null;
    draggingNow = null;
    draggingCanvas = false;
  });

  canvas.addEventListener("mouseleave", () => {
    draggingEvent = null;
    draggingNow = null;
    draggingCanvas = false;
  });

  canvas.addEventListener("touchstart", e => {
    e.preventDefault();
    if (e.touches.length > 1) {
      // A second finger ends the drag or long press, and lifting them selects nothing
      clearTimeout(longPressTimeout);
      draggingEvent = null;
      draggingNow = null;
      draggingCanvas = false;
      didDrag = true;
      return;
    }
    didDrag = false;
    const touch = e.touches[0];
    const { x: tx, y: ty } = clientToCanvas(touch.clientX, touch.clientY);
    mouseDownPos.x = tx;
    mouseDownPos.y = ty;

    draggingEvent = findEventAt(tx, ty, TOUCH_HIT_RADIUS);
    draggingNow = draggingEvent ? null : findNowLineAt(tx, ty, 20);
    if (draggingNow) {
      stopNowPlay();
    } else if (draggingEvent) {
      const p = draggingEvent;
      longPressTimeout = setTimeout(() => {
        contextEvent = p;
        showContextMenu(touch.pageX, touch.pageY);
        // The menu has the press now: lifting the finger must not change the selection, nor a slip move the event
        draggingEvent = null;
        didDrag = true;
      }, 800);
    } else {
      draggingCanvas = true;
      canvasDragStart.x = tx;
      canvasDragStart.y = ty;
      originStart.x = origin.x;
      originStart.y = origin.y;
    }
  });

  canvas.addEventListener("touchmove", e => {
    e.preventDefault();
    const touch = e.touches[0];
    const { x: tx, y: ty } = clientToCanvas(touch.clientX, touch.clientY);

    if (!didDrag) {
      const dx = tx - mouseDownPos.x, dy = ty - mouseDownPos.y;
      if (dx * dx + dy * dy < DRAG_THRESHOLD * DRAG_THRESHOLD) return;
      didDrag = true;
    }

    if (longPressTimeout) {
      clearTimeout(longPressTimeout);
      longPressTimeout = null;
    }

    if (draggingEvent) {
      moveEventToCanvasPoint(draggingEvent, tx, ty);
      draw();
    } else if (draggingNow) {
      moveNowLineToCanvasPoint(draggingNow, tx, ty);
    } else if (draggingCanvas) {
      const nextOrigin = {
        x: originStart.x + (tx - canvasDragStart.x),
        y: originStart.y + (ty - canvasDragStart.y)
      };
      origin = clampOriginToViewport(nextOrigin);
      draw();
    }
  });

  canvas.addEventListener("touchend", () => {
    if (longPressTimeout) clearTimeout(longPressTimeout);

    if (!didDrag) {
      if (draggingEvent) {
        toggleSelection(draggingEvent);
      } else if (draggingNow) {
        // A tap on a now line leaves the selection alone
      } else {
        // Tap-to-select: nearest event within threshold
        const nearest = findEventAt(mouseDownPos.x, mouseDownPos.y, TOUCH_SELECT_RADIUS);
        if (nearest) toggleSelection(nearest);
        else selection = [];
      }
      draw();
    }
    draggingEvent = null;
    draggingNow = null;
    draggingCanvas = false;
  });

  canvas.addEventListener("touchcancel", () => {
    if (longPressTimeout) clearTimeout(longPressTimeout);
    draggingEvent = null;
    draggingNow = null;
    draggingCanvas = false;
  });

  function showContextMenu(pageX, pageY) {
    contextMenu.style.display = "block";
    // Kept inside the page, so it is never cut off beside the diagram's right edge
    const right = window.scrollX + document.documentElement.clientWidth - contextMenu.offsetWidth - 8;
    contextMenu.style.left = Math.min(pageX, right) + "px";
    contextMenu.style.top = pageY + "px";
  }

  canvas.addEventListener("contextmenu", e => {
    e.preventDefault();
    const { x: mx, y: my } = clientToCanvas(e.clientX, e.clientY);
    const p = findEventAt(mx, my, MOUSE_HIT_RADIUS);
    if (p) {
      contextEvent = p;
      showContextMenu(e.pageX, e.pageY);
      return;
    }
    contextMenu.style.display = "none";
  });

  function removeEvent(p) {
    selection = selection.filter(q => q !== p);
    const idx = events.indexOf(p);
    if (idx !== -1) {
      availableLabels.push(p.label);
      events.splice(idx, 1);
    }
    renderEventTable();
    draw();
  }

  contextRemoveEvent.addEventListener("click", () => {
    if (contextEvent) {
      const p = contextEvent;
      contextEvent = null;
      contextMenu.style.display = "none";
      removeEvent(p);
    }
  });

  coordinatesDiv.addEventListener("click", e => {
    const button = e.target.closest(".remove-event-btn");
    const p = button && eventForInput(button);
    if (p) removeEvent(p);
  });

  document.addEventListener("click", e => {
    if (!contextMenu.contains(e.target)) {
      contextMenu.style.display = "none";
    }
  });

  document.addEventListener("keydown", e => {
    if (e.key === "Escape") contextMenu.style.display = "none";
  });

  document.addEventListener("touchstart", e => {
    if (!contextMenu.contains(e.target)) {
      contextMenu.style.display = "none";
    }
  });

  // Random free whole-number point inside the visible future light cone, in
  // display coordinates (the light cone is the same in every frame)
  function getRandomGridFutureConeEvent() {
    const { xMin, xMax, tMin, tMax } = getBoundingBox();
    const PAD = 0.3;
    const taken = new Set(events.map(p => {
      const d = toDisplay(p);
      return `${Math.round(d.x * 1000)},${Math.round(d.t * 1000)}`;
    }));
    const free = [];
    for (let t = Math.max(1, Math.ceil(tMin + PAD)); t <= Math.floor(tMax - PAD); t++) {
      for (let x = Math.ceil(Math.max(xMin + PAD, -t + 1)); x <= Math.floor(Math.min(xMax - PAD, t - 1)); x++) {
        if (!taken.has(`${x * 1000},${t * 1000}`)) free.push({ x, t });
      }
    }
    return free.length ? free[Math.floor(Math.random() * free.length)] : null;
  }

  function getRandomVisibleFutureConeEvent() {
    const { xMin, xMax, tMin, tMax } = getBoundingBox();
    const EVENT_VIEW_PADDING = 0.15;
    const MIN_EVENT_T = 0.1;

    const visibleXMin = xMin + EVENT_VIEW_PADDING;
    const visibleXMax = xMax - EVENT_VIEW_PADDING;
    const visibleTMin = tMin + EVENT_VIEW_PADDING;
    const visibleTMax = tMax - EVENT_VIEW_PADDING;

    if (visibleXMin > visibleXMax || visibleTMin > visibleTMax) {
      return null;
    }

    const minAllowedT = Math.max(
      MIN_EVENT_T,
      visibleTMin,
      visibleXMin,
      -visibleXMax
    );
    const maxAllowedT = visibleTMax;

    if (minAllowedT > maxAllowedT) {
      return null;
    }

    const newT = minAllowedT + Math.random() * (maxAllowedT - minAllowedT);
    const minAllowedX = Math.max(visibleXMin, -newT);
    const maxAllowedX = Math.min(visibleXMax, newT);

    if (minAllowedX > maxAllowedX) {
      return null;
    }

    const newX = minAllowedX + Math.random() * (maxAllowedX - minAllowedX);
    return { x: newX, t: newT };
  }

  addEventBtn.addEventListener("click", () => {
    if (events.length >= MAX_EVENTS) return;

    const displayCoords = getRandomGridFutureConeEvent() || getRandomVisibleFutureConeEvent();
    if (!displayCoords) {
      alert("Current view does not intersect the future light cone. Pan the diagram and try again.");
      return;
    }

    const rest = fromDisplay(displayCoords);
    events.push({
      label: getNextLabel(),
      x: rest.x,
      t: rest.t
    });

    renderEventTable();
    draw();
  });

  removeAllEventsBtn.addEventListener("click", () => {
    events.forEach(p => availableLabels.push(p.label));
    events = [];
    selection = [];
    renderEventTable();
    draw();
  });

  // ---- Velocity inputs: slider, stepper and typed value kept in step ----

  function roundSpeed(value) {
    const rounded = Math.round(Math.max(-SPEED_LIMIT, Math.min(SPEED_LIMIT, value)) * 100) / 100;
    return rounded === 0 ? 0 : rounded;
  }

  function bindStepper(minus, plus, change) {
    for (const [button, direction] of [[minus, -1], [plus, 1]]) {
      let delay = null;
      let timer = null;
      const stop = () => {
        clearTimeout(delay);
        clearInterval(timer);
        delay = timer = null;
      };
      button.addEventListener("pointerdown", event => {
        if (event.button !== 0) return;
        event.preventDefault();
        change(direction);
        stop();
        delay = setTimeout(() => { timer = setInterval(() => change(direction), 90); }, 420);
      });
      for (const type of ["pointerup", "pointerleave", "pointercancel", "blur"]) button.addEventListener(type, stop);
      // Keyboard activation arrives as a click with no pointer
      button.addEventListener("click", event => { if (event.detail === 0) change(direction); });
    }
  }

  function bindSpeedControl(slider, input, minus, plus) {
    const set = value => {
      const rounded = roundSpeed(value);
      slider.value = rounded;
      input.value = rounded.toFixed(2);
      draw();
    };
    slider.addEventListener("input", () => {
      input.value = parseFloat(slider.value).toFixed(2);
      draw();
    });
    input.addEventListener("input", () => {
      const value = parseFloat(input.value);
      if (!Number.isFinite(value) || Math.abs(value) > SPEED_LIMIT) return;
      slider.value = roundSpeed(value);
      draw();
    });
    input.addEventListener("change", () => {
      const value = parseFloat(input.value);
      set(Number.isFinite(value) ? value : parseFloat(slider.value));
    });
    bindStepper(minus, plus, direction => set(parseFloat(slider.value) + direction * 0.01));
    input.value = parseFloat(slider.value).toFixed(2);
    return set;
  }

  const setSpeed = bindSpeedControl(speedSlider, speedInput,
    document.getElementById("speedMinus"), document.getElementById("speedPlus"));
  const setObjectVelocity = bindSpeedControl(velocitySlider, velocityInput,
    document.getElementById("velocityMinus"), document.getElementById("velocityPlus"));

  alignFramesBtn.addEventListener("click", () => setSpeed(0));

  const DEFAULT_ORIGIN = { x: VIEW_W * 0.5, y: VIEW_H * 0.9 };
  document.getElementById("resetViewBtn").addEventListener("click", () => {
    origin = clampOriginToViewport(DEFAULT_ORIGIN);
    draw();
  });

  // ---- Rod length ----

  function setRodValue(value) {
    const clamped = Math.min(ROD_MAX, Math.max(ROD_MIN, Math.round(value * 10) / 10));
    rodInput.value = clamped.toFixed(2);
  }
  bindStepper(document.getElementById("rodMinus"), document.getElementById("rodPlus"), direction => {
    setRodValue(getRodLength() + direction * 0.1);
    draw();
  });
  rodInput.addEventListener("input", () => {
    if (Number.isFinite(parseFloat(rodInput.value))) draw();
  });
  rodInput.addEventListener("change", () => {
    const value = parseFloat(rodInput.value);
    setRodValue(Number.isFinite(value) ? value : 2);
    draw();
  });

  // ---- Now lines: value, dragging and sweeping ----

  const NOW_LIMIT = 10;
  const NOW_SPEED = 0.8; // units of τ per second while playing
  const PLAY_ICON = "M8 5v14l11-7z";
  const PAUSE_ICON = "M7 5h3v14H7zM14 5h3v14h-3z";

  function setNowValue(value) {
    nowTau = Math.min(NOW_LIMIT, Math.max(-NOW_LIMIT, value));
    nowSlider.value = nowTau;
    if (document.activeElement !== nowInput) nowInput.value = nowTau.toFixed(2);
  }

  function setNow(value) {
    setNowValue(value);
    draw();
  }

  function moveNowLineToCanvasPoint(key, cx, cy) {
    const ptS = fromDisplay(toMinkowskiCoords(cx, cy));
    const t = key === "S" ? ptS.t : boost(ptS, getSpeed()).t;
    setNow(Math.round(snapToGrid(t) * 100) / 100);
  }

  function nowRange() {
    const { tMin, tMax } = getBoundingBox();
    return [Math.max(-NOW_LIMIT, Math.floor(tMin)), Math.min(NOW_LIMIT, Math.ceil(tMax))];
  }

  function stopNowPlay() {
    if (!nowPlaying) return;
    cancelAnimationFrame(nowPlaying.frame);
    nowPlaying = null;
    nowPlayBtn.querySelector("path").setAttribute("d", PLAY_ICON);
    nowPlayBtn.setAttribute("aria-label", "Play the now lines");
  }

  function startNowPlay() {
    const [lo, hi] = nowRange();
    if (nowTau >= hi - 0.01) setNowValue(lo);
    nowPlayBtn.querySelector("path").setAttribute("d", PAUSE_ICON);
    nowPlayBtn.setAttribute("aria-label", "Pause the now lines");
    const step = now => {
      if (!nowPlaying) return;
      const elapsed = Math.min(0.1, (now - nowPlaying.last) / 1000);
      nowPlaying.last = now;
      const next = nowTau + elapsed * NOW_SPEED;
      const top = nowRange()[1];
      if (next >= top) {
        setNow(top);
        stopNowPlay();
        return;
      }
      setNow(next);
      nowPlaying.frame = requestAnimationFrame(step);
    };
    nowPlaying = { last: performance.now(), frame: requestAnimationFrame(step) };
  }

  nowPlayBtn.addEventListener("click", () => (nowPlaying ? stopNowPlay() : startNowPlay()));
  nowSlider.addEventListener("input", () => {
    stopNowPlay();
    setNow(parseFloat(nowSlider.value));
  });
  nowInput.addEventListener("input", () => {
    const value = parseFloat(nowInput.value);
    if (!Number.isFinite(value)) return;
    stopNowPlay();
    setNow(value);
  });
  nowInput.addEventListener("change", () => {
    const value = parseFloat(nowInput.value);
    setNow(Number.isFinite(value) ? value : nowTau);
    nowInput.value = nowTau.toFixed(2);
  });
  bindStepper(document.getElementById("nowMinus"), document.getElementById("nowPlus"), direction => {
    stopNowPlay();
    setNow(Math.round((nowTau + direction * 0.1) * 100) / 100);
  });

  // ---- Scenarios: each sets up the diagram for one idea ----

  const SHOW_TOGGLES = { hyperbola: hyperbolaToggle, simultaneity: simultaneityToggle };

  function setAxesShown(value) {
    axesShown = value;
    axesButtons.forEach(button => button.setAttribute("aria-pressed", String(button.dataset.axes === value)));
  }
  axesButtons.forEach(button => button.addEventListener("click", () => {
    setAxesShown(button.dataset.axes);
    draw();
  }));

  // The events table: open in free exploration, folded away in the scenarios
  function setTableShown(shown) {
    coordinatesDiv.hidden = !shown;
    tableToggleBtn.setAttribute("aria-expanded", String(shown));
    tableToggleBtn.textContent = shown ? "Hide table" : "Show table";
    syncControlPanelHeight();
  }
  tableToggleBtn.addEventListener("click", () => setTableShown(coordinatesDiv.hidden));
  const { DEFAULT_SHOW, SCENARIOS } = window.LorentzScenarios;

  function applyScenario(key) {
    const scenario = SCENARIOS[key] || SCENARIOS.free;
    key = SCENARIOS[key] ? key : "free";
    stopNowPlay();

    const show = { ...DEFAULT_SHOW, ...scenario.show };
    Object.entries(SHOW_TOGGLES).forEach(([name, toggle]) => {
      toggle.checked = show[name];
    });
    setAxesShown(show.axes);
    setTableShown(key === "free");
    velocityToggle.checked = scenario.clock !== undefined;
    rodToggle.checked = scenario.rod !== undefined;
    setRodValue(scenario.rod ?? 2);
    setNowValue(scenario.tau ?? 2);
    setObjectVelocity(scenario.clock ?? 0.3);

    viewFrame = "S";
    viewAnimation = null;
    Object.entries(viewButtons).forEach(([frame, button]) => {
      button.setAttribute("aria-pressed", String(frame === "S"));
    });
    origin = clampOriginToViewport(DEFAULT_ORIGIN);

    events = [];
    nextEventLabelCode = "A".charCodeAt(0);
    availableLabels = [];
    scenario.events.forEach(([x, t]) => events.push({ label: getNextLabel(), x, t }));
    selection = (scenario.select || []).map(i => events[i]);

    scenarioSelect.value = key;
    scenarioSelect.title = scenario.prompt;
    renderEventTable();
    setSpeed(scenario.v);
    syncControlPanelHeight();
  }

  scenarioSelect.addEventListener("change", () => {
    applyScenario(scenarioSelect.value);
    const url = new URL(window.location.href);
    if (scenarioSelect.value === "free") url.searchParams.delete("scenario");
    else url.searchParams.set("scenario", scenarioSelect.value);
    history.replaceState(null, "", url);
  });
  document.getElementById("scenarioReloadBtn").addEventListener("click", () => applyScenario(scenarioSelect.value));

  // Below 900px the panels stack: keep the velocity controls right under
  // the canvas so the diagram stays in view while v changes
  const narrowLayout = window.matchMedia("(max-width: 900px)");
  const velocitySection = document.getElementById("velocitySection");
  const scenarioSection = document.getElementById("scenarioSection");
  const viewBar = diagramContainer.querySelector(".view-bar");
  function placeVelocityControls() {
    if (narrowLayout.matches) {
      diagramContainer.insertBefore(velocitySection, viewBar);
    } else {
      controlsContainer.insertBefore(velocitySection, scenarioSection.nextSibling);
    }
    syncControlPanelHeight();
  }
  narrowLayout.addEventListener("change", placeVelocityControls);
  placeVelocityControls();

  viewButtons.S.addEventListener("click", () => setViewFrame("S"));
  viewButtons.Sp.addEventListener("click", () => setViewFrame("Sp"));

  [velocityToggle, hyperbolaToggle, simultaneityToggle, rodToggle]
    .forEach(toggle => toggle.addEventListener("change", () => {
      draw();
      syncControlPanelHeight();
    }));
  window.addEventListener("resize", () => {
    if (sizeCanvasBitmap()) draw();
    syncControlPanelHeight();
  });

  applyScenario(new URLSearchParams(window.location.search).get("scenario") || "free");

  // What the scenario guides (guide.js) need: where things are drawn, and a few actions
  function canvasToClient(c) {
    const r = canvas.getBoundingClientRect();
    return {
      x: r.left + c.x * r.width / VIEW_W,
      y: r.top + c.y * r.height / VIEW_H,
      inside: c.x >= 0 && c.x <= VIEW_W && c.y >= 0 && c.y <= VIEW_H
    };
  }
  window.LorentzApp = {
    applyScenario,
    setViewFrame,
    viewFrame: () => viewFrame,
    // Labels of the selected events, in the order they were selected
    selectedLabels: () => selection.filter(p => events.includes(p)).map(p => p.label),
    // A point given in S coordinates, in viewport pixels
    pointToClient: (x, t) => {
      const d = toDisplay({ x, t });
      return canvasToClient(toCanvasCoords(d.x, d.t));
    },
    // The first pill whose text passes the test, in viewport pixels
    pillRect: test => {
      const pill = drawnPills.find(p => test(p.text));
      if (!pill) return null;
      const a = canvasToClient({ x: pill.left, y: pill.top });
      const b = canvasToClient({ x: pill.left + pill.width, y: pill.top + pill.height });
      return { left: a.x, top: a.y, right: b.x, bottom: b.y, width: b.x - a.x, height: b.y - a.y };
    }
  };
  window.dispatchEvent(new Event("lorentz:ready"));
});
