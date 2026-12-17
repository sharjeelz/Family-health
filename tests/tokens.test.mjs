import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import tailwind from "../tailwind.config.js";

const css = readFileSync(new URL("../app/globals.css", import.meta.url), "utf8");
const TOKENS = ["bg", "fg", "muted", "accent", "inverse", "on-inverse", "good", "danger", "surface", "raised", "line"];

function block(selector) {
  const start = css.indexOf(`${selector} {`);
  assert.notEqual(start, -1, `${selector} block missing`);
  return css.slice(start, css.indexOf("}", start));
}

test("every colour token has a day and a night value", () => {
  for (const sel of [":root", '[data-theme="night"]']) {
    const b = block(sel);
    for (const t of TOKENS) assert.match(b, new RegExp(`--c-${t}:`), `${sel} lacks --c-${t}`);
  }
});

test("Tailwind exposes every token as a colour", () => {
  const colors = tailwind.theme.extend.colors;
  for (const t of TOKENS) assert.ok(colors[t], `Tailwind colour ${t} missing`);
});
