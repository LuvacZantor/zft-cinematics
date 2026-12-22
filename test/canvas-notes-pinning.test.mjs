import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";

test("Canvas Notes marker positions bypass inherited button transitions", () => {
  const css = readFileSync(new URL("../styles/canvas-notes.css", import.meta.url), "utf8");
  const manifest = JSON.parse(readFileSync(new URL("../module.json", import.meta.url), "utf8"));
  assert.ok(manifest.styles.includes("styles/canvas-notes.css"), "marker CSS must be loaded");
  const rule = css.match(/#zft-canvas-notes-overlay\s+\.zft-cn-marker\s*\{([^}]*)\}/);
  assert.ok(rule, "override must be scoped to the marker buttons");
  assert.match(rule[1], /(?:^|[;\s])transition:\s*none\s*!important\s*;/);
  assert.match(rule[1], /position:\s*absolute\s*;/);
  assert.match(rule[1], /transform:\s*translate\(-50%,\s*-50%\)\s*;/);
});
