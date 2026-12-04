/* PanPhy3D icons: 24px line icons for the toolbar and small drawings for the shape tiles. */

const ICONS = {
  undo: '<path d="M9 14L4 9l5-5"/><path d="M4 9h11a5 5 0 010 10h-3"/>',
  redo: '<path d="M15 14l5-5-5-5"/><path d="M20 9H9a5 5 0 000 10h3"/>',
  multi: '<path d="M3 3l8 4-3.5 1L6 11.5z"/><rect x="11" y="11" width="10" height="10" rx="2"/><path d="M16 13.5v5M13.5 16h5"/>',
  merge: '<path d="M3.5 3.5h10v6h7v11h-11v-6h-6z"/>',
  subtract: '<path d="M3.5 3.5h13v6h-7v7h-6z"/><rect x="10" y="10" width="10.5" height="10.5" rx="1" stroke-dasharray="2.2 2.2"/>',
  intersect: '<rect x="3.5" y="3.5" width="12" height="12" rx="1" stroke-dasharray="2.2 2.2"/><rect x="8.5" y="8.5" width="12" height="12" rx="1" stroke-dasharray="2.2 2.2"/><rect x="8.5" y="8.5" width="7" height="7" fill="currentColor" fill-opacity=".3"/>',
  duplicate: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 00-2-2H6a2 2 0 00-2 2v8a2 2 0 002 2h2"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6"/>',
  drop: '<path d="M12 3v11M7.5 9.5L12 14l4.5-4.5"/><path d="M4 19.5h16"/>',
  fit: '<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/><rect x="8" y="8" width="8" height="8" rx="1"/>',
  home: '<path d="M4 11l8-7 8 7"/><path d="M6.5 9.5V20h11V9.5"/>',
  panelRight: '<rect x="3" y="4" width="18" height="16" rx="2.5"/><path d="M15 4v16"/><path d="M16 5h3a1 1 0 011 1v12a1 1 0 01-1 1h-3z" fill="currentColor" stroke="none" opacity=".2"/>',
  folder: '<path d="M3.5 7.5a2 2 0 012-2h4l2 2.2h7a2 2 0 012 2V17a2 2 0 01-2 2h-13a2 2 0 01-2-2z"/>',
  guide: '<path d="M4 5.5c2.7-1.3 5.4-1.3 8 0v14c-2.6-1.3-5.3-1.3-8 0zM20 5.5c-2.7-1.3-5.4-1.3-8 0v14c2.6-1.3 5.3-1.3 8 0z"/>',
  export: '<path d="M12 3.5v11M7.5 10L12 14.5 16.5 10"/><path d="M4.5 15.5v2.5a2 2 0 002 2h11a2 2 0 002-2v-2.5"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  backspace: '<path d="M9 5.5h10a2 2 0 012 2v9a2 2 0 01-2 2H9L3 12z"/><path d="M12 9.5l5 5M17 9.5l-5 5"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  mirror: '<path d="M12 3v18" stroke-dasharray="2 2.2"/><path d="M9 6.5L3.5 18H9z"/><path d="M15 6.5l5.5 11.5H15z"/>',
  repeat: '<rect x="3" y="8" width="5" height="8" rx="1"/><rect x="9.5" y="8" width="5" height="8" rx="1"/><rect x="16" y="8" width="5" height="8" rx="1"/>',
  align: '<path d="M4.5 3.5v17"/><rect x="7.5" y="6" width="12" height="4.5" rx="1"/><rect x="7.5" y="13.5" width="7.5" height="4.5" rx="1"/>',
  // Align: X and Z seen from the front; Y as footprints on a floor seen at a slant, its near edge the front.
  alignXLow: '<path d="M4.5 3.5v17"/><rect x="7.5" y="6" width="12" height="4.5" rx="1"/><rect x="7.5" y="13.5" width="7.5" height="4.5" rx="1"/>',
  alignXMid: '<path d="M12 3.5v17"/><rect x="5" y="6" width="14" height="4.5" rx="1"/><rect x="8" y="13.5" width="8" height="4.5" rx="1"/>',
  alignXHigh: '<path d="M19.5 3.5v17"/><rect x="4.5" y="6" width="12" height="4.5" rx="1"/><rect x="9" y="13.5" width="7.5" height="4.5" rx="1"/>',
  alignYLow: '<path d="M2.5 20.5 16.5 20.5 21.5 8.5 7.5 8.5z" stroke-opacity=".45"/><path d="M2.5 20.5H16.5" stroke-width="2.4"/><path d="M4 20.5 9 20.5 11.25 15.1 6.25 15.1z" fill="currentColor" fill-opacity=".25"/><path d="M10.5 20.5 14.5 20.5 16 16.9 12 16.9z" fill="currentColor" fill-opacity=".25"/>',
  alignYMid: '<path d="M2.5 20.5 16.5 20.5 21.5 8.5 7.5 8.5z" stroke-opacity=".45"/><path d="M5 14.5H19" stroke-width="2.4"/><path d="M5.38 17.2 10.38 17.2 12.62 11.8 7.62 11.8z" fill="currentColor" fill-opacity=".25"/><path d="M12.25 16.3 16.25 16.3 17.75 12.7 13.75 12.7z" fill="currentColor" fill-opacity=".25"/>',
  alignYHigh: '<path d="M2.5 20.5 16.5 20.5 21.5 8.5 7.5 8.5z" stroke-opacity=".45"/><path d="M7.5 8.5H21.5" stroke-width="2.4"/><path d="M6.75 13.9 11.75 13.9 14 8.5 9 8.5z" fill="currentColor" fill-opacity=".25"/><path d="M14 12.1 18 12.1 19.5 8.5 15.5 8.5z" fill="currentColor" fill-opacity=".25"/>',
  alignZLow: '<path d="M3.5 19.5h17"/><rect x="6" y="4.5" width="4.5" height="12" rx="1"/><rect x="13.5" y="9" width="4.5" height="7.5" rx="1"/>',
  alignZMid: '<path d="M3.5 12h17"/><rect x="6" y="5" width="4.5" height="14" rx="1"/><rect x="13.5" y="8" width="4.5" height="8" rx="1"/>',
  alignZHigh: '<path d="M3.5 4.5h17"/><rect x="6" y="7.5" width="4.5" height="12" rx="1"/><rect x="13.5" y="7.5" width="4.5" height="7.5" rx="1"/>',
  // Touch: the first object (filled) stays; the second moves, along the arrow, until they meet.
  touchX: '<path d="M2.5 20.5h19" stroke-opacity=".45"/><rect x="3" y="9" width="8" height="11.5" rx="1" fill="currentColor" fill-opacity=".25"/><rect x="11" y="13" width="6.5" height="7.5" rx="1"/><path d="M21.5 6.5h-7M17 4l-2.5 2.5L17 9"/>',
  touchY: '<path d="M2.5 20.5 16.5 20.5 21.5 8.5 7.5 8.5z" stroke-opacity=".45"/><path d="M4 20.5 10 20.5 12.25 15.1 6.25 15.1z" fill="currentColor" fill-opacity=".25"/><path d="M6.75 15.1 11.75 15.1 13.75 10.3 8.75 10.3z"/><path d="M18.75 9.1L16.5 14.5M18.68 13.08L16.5 14.5L15.97 11.95"/>',
  touchZ: '<path d="M2.5 21h19" stroke-opacity=".45"/><rect x="4" y="14" width="16" height="7" rx="1" fill="currentColor" fill-opacity=".25"/><rect x="8.5" y="8" width="7" height="6" rx="1"/><path d="M12 1.5v4.5M9.5 3.8L12 6l2.5-2.2"/>',
  pin: '<path d="M9 3.5h6M10 3.5v6l-3 4h10l-3-4v-6M12 13.5v7"/>',
  turn: '<path d="M19.5 12a7.5 7.5 0 11-2.2-5.3"/><path d="M19.5 3.5v4.5H15"/>',
  round: '<path d="M4.5 20V12a7.5 7.5 0 017.5-7.5h7.5"/><path d="M4.5 20h15V4.5" stroke-dasharray="2 2.2"/>',
  clear: '<path d="M4.5 20h15"/><path d="M13.5 4.5l6 6-7.5 7.5H7.5l-3-3z"/><path d="M9.5 8.5l6 6"/>',
  more: '<circle cx="5.5" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="18.5" cy="12" r="1.4"/>',
  hollow: '<path d="M4.5 5.5h15l-1.6 13.2a2 2 0 01-2 1.8H8.1a2 2 0 01-2-1.8z"/><path d="M8.2 5.8l1.1 10.7h5.4l1.1-10.7"/>'
};

export function icon(name) {
  return `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${ICONS[name] || ''}</svg>`;
}

// Shape tiles, drawn in a 48 × 36 box. The .s-fill parts take the tile's tint.
const SHAPE_ART = {
  box: '<path class="s-fill" d="M24 4l15 7v15l-15 7-15-7V11z"/><path d="M24 4l15 7v15l-15 7-15-7V11z"/><path d="M9 11l15 7 15-7M24 18v15"/>',
  cylinder: '<path class="s-fill" d="M10 9c0-6.5 28-6.5 28 0v18c0 6.5-28 6.5-28 0z"/><ellipse cx="24" cy="9" rx="14" ry="5"/><path d="M10 9v18c0 6.5 28 6.5 28 0V9"/>',
  sphere: '<circle class="s-fill" cx="24" cy="18" r="14.5"/><circle cx="24" cy="18" r="14.5"/><path d="M9.5 18c0 5 29 5 29 0"/>',
  cone: '<path class="s-fill" d="M24 3.5L37.6 28c1.4 6.4-28.6 6.4-27.2 0z"/><path d="M24 3.5L10.4 28M24 3.5L37.6 28"/><path d="M10.4 28c-1.4 6.4 28.6 6.4 27.2 0"/><path d="M10.4 28c1.5-4.8 25.7-4.8 27.2 0" stroke-dasharray="2 2.4"/>',
  torus: '<path class="s-fill" fill-rule="evenodd" d="M24 8c9.4 0 17 4.5 17 10s-7.6 10-17 10S7 23.5 7 18 14.6 8 24 8zm0 6.5c-4.4 0-8 1.3-8 3s3.6 3 8 3 8-1.3 8-3-3.6-3-8-3z"/><ellipse cx="24" cy="18" rx="17" ry="10"/><ellipse cx="24" cy="17.5" rx="8" ry="3"/>',
  prism: '<path class="s-fill" d="M14 5h20l7 6v14l-7 6H14l-7-6V11z"/><path d="M14 5h20l7 6-7 6H14l-7-6z"/><path d="M7 11v14l7 6h20l7-6V11M14 17v14M34 17v14"/>',
  rect: '<rect class="s-fill" x="8" y="8" width="32" height="20" rx="1"/><rect x="8" y="8" width="32" height="20" rx="1"/><circle class="s-dot" cx="8" cy="8" r="2.4"/><circle class="s-dot" cx="40" cy="28" r="2.4"/>',
  circle: '<circle class="s-fill" cx="24" cy="18" r="13.5"/><circle cx="24" cy="18" r="13.5"/><circle class="s-dot" cx="24" cy="18" r="2.4"/><path d="M24 18h13.5" stroke-dasharray="2 2.4"/>',
  free: '<path class="s-fill" d="M12 21c-4-7 1-15 9-15 5 0 6 3 11 3 7 0 9 8 5 14-3 5-9 7-14 5-4-1.5-8-2-11-7z"/><path d="M12 21c-4-7 1-15 9-15 5 0 6 3 11 3 7 0 9 8 5 14-3 5-9 7-14 5-4-1.5-8-2-11-7z"/><circle class="s-dot" cx="12" cy="21" r="2.4"/>',
  revolve: '<path class="s-fill" d="M24 5c7 0 11 3 10 8-1 4-5 5-4 10 .6 3 4 4 4 8H24z"/><path d="M24 5c7 0 11 3 10 8-1 4-5 5-4 10 .6 3 4 4 4 8"/><path d="M24 5c-7 0-11 3-10 8 1 4 5 5 4 10-.6 3-4 4-4 8" stroke-dasharray="2 2.4"/><path d="M24 2v32" stroke-dasharray="5 2 1 2"/><circle class="s-dot" cx="34" cy="31" r="2.4"/>',
  text: '<path class="s-fill" d="M10 31L20.5 5h7L38 31h-7l-2.2-6H19.2L17 31z"/><path d="M10 31L20.5 5h7L38 31h-7l-2.2-6H19.2L17 31z"/><path d="M21.3 19h5.4L24 11.6z"/>',
  poly: '<path class="s-fill" d="M9 27L13 8l18-3 9 14-10 12z"/><path d="M9 27L13 8l18-3 9 14-10 12z"/><circle class="s-dot" cx="9" cy="27" r="2.4"/><circle class="s-dot" cx="13" cy="8" r="2.4"/><circle class="s-dot" cx="31" cy="5" r="2.4"/><circle class="s-dot" cx="40" cy="19" r="2.4"/><circle class="s-dot" cx="30" cy="31" r="2.4"/>'
};

export function shapeArt(name) {
  return `<svg viewBox="0 0 48 36" aria-hidden="true" focusable="false">${SHAPE_ART[name] || ''}</svg>`;
}
