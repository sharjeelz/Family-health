import { test } from "node:test";
import assert from "node:assert/strict";
import { fitZoom, nextZoom } from "../lib/fit.js";

test("fits the tighter of width and height, up to 1.5×", () => {
  assert.equal(fitZoom(1280, 800), 1);
  assert.equal(fitZoom(1080, 720), 1080 / 1280);
  assert.equal(fitZoom(1280, 600), 600 / 800);
  assert.equal(fitZoom(3000, 2000), 1.5);
});

test("the keyboard opening does not shrink the page", () => {
  const last = { width: 1080, zoom: fitZoom(1080, 720) };
  // Keyboard up while typing: same width, much shorter.
  assert.equal(nextZoom({ width: 1080, height: 380, editing: true, last }), last.zoom);
  // Keyboard gone again: back to fitting the full height.
  assert.equal(nextZoom({ width: 1080, height: 720, editing: false, last }), fitZoom(1080, 720));
});

test("a real resize still refits, even while typing", () => {
  const last = { width: 1080, zoom: fitZoom(1080, 720) };
  assert.equal(nextZoom({ width: 720, height: 1080, editing: true, last }), fitZoom(720, 1080)); // rotated
  assert.equal(nextZoom({ width: 1080, height: 600, editing: false, last }), fitZoom(1080, 600)); // not typing
  assert.equal(nextZoom({ width: 1080, height: 720, editing: false, last: null }), fitZoom(1080, 720));
});
