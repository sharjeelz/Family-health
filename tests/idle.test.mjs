import { test } from "node:test";
import assert from "node:assert/strict";
import { shouldHoldHome, idleTick, IDLE_MS } from "../lib/idle.js";

function fakeDoc({ hold = false, media = [] } = {}) {
  return {
    querySelector: (sel) => (sel === "[data-hold-home]" && hold ? {} : null),
    querySelectorAll: () => media,
  };
}

test("holds Home back during a takeover or while audio plays", () => {
  assert.equal(shouldHoldHome(fakeDoc()), false);
  assert.equal(shouldHoldHome(fakeDoc({ hold: true })), true);
  assert.equal(shouldHoldHome(fakeDoc({ media: [{ paused: false, ended: false }] })), true);
  assert.equal(shouldHoldHome(fakeDoc({ media: [{ paused: true, ended: false }] })), false);
  assert.equal(shouldHoldHome(fakeDoc({ media: [{ paused: false, ended: true }] })), false);
  assert.equal(shouldHoldHome(null), false);
});

test("goes Home after two untouched minutes", () => {
  assert.equal(idleTick({ now: IDLE_MS - 1, lastTouch: 0, held: false, onHome: false }).goHome, false);
  assert.equal(idleTick({ now: IDLE_MS, lastTouch: 0, held: false, onHome: false }).goHome, true);
});

test("never while held, and the two minutes restart when the hold ends", () => {
  const held = idleTick({ now: 10 * IDLE_MS, lastTouch: 0, held: true, onHome: false });
  assert.equal(held.goHome, false);
  assert.equal(held.lastTouch, 10 * IDLE_MS);
  const after = idleTick({ now: 10 * IDLE_MS + 1000, lastTouch: held.lastTouch, held: false, onHome: false });
  assert.equal(after.goHome, false);
});

test("does nothing while already on Home", () => {
  assert.equal(idleTick({ now: 10 * IDLE_MS, lastTouch: 0, held: false, onHome: true }).goHome, false);
});
