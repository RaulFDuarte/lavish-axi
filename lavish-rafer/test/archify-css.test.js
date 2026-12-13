import assert from "node:assert/strict";
import test from "node:test";
import { scopeCss } from "../src/archify.js";

test("CSS do archify fica preso ao diagrama", () => {
  const css = scopeCss(
    ':root, [data-theme="dark"] { --x: 1 } [data-theme="light"] .c-node { fill: #fff } svg .c-node, .hit:hover { fill: none } @keyframes archify-x { from { opacity: 0 } }',
    ".lr-dg-a",
  );
  assert.match(css, /\.lr-dg-a svg, \.lr-dg-a svg \{ --x: 1 \}/);
  assert.doesNotMatch(css, /light/);
  assert.match(css, /\.lr-dg-a svg \.c-node, \.lr-dg-a \.hit:hover/);
  assert.match(css, /@keyframes archify-x \{ from \{ opacity: 0 \} \}/);
});
