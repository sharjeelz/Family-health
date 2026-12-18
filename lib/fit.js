// How much to zoom the page so the 1280×800 design fits the screen. Pure, so
// it can be tested (tests/fit.test.mjs); components/FitToScreen.js applies it.
export const DESIGN_W = 1280;
export const DESIGN_H = 800;
export const MAX_ZOOM = 1.5;

export function fitZoom(width, height) {
  if (!width || !height) return 1;
  return Math.min(MAX_ZOOM, width / DESIGN_W, height / DESIGN_H);
}

// On every resize. The on-screen keyboard also arrives as a resize: Android
// shortens the page to the space above it, which used to shrink the whole
// dashboard to fit that sliver. So while something is being typed into and
// the width has not changed (a keyboard, not a rotation), keep the zoom.
export function nextZoom({ width, height, editing, last }) {
  if (last && editing && width === last.width) return last.zoom;
  return fitZoom(width, height);
}
