import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = p => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const html = read("index.html");
const app = read("app.js");
const css = read("styles.css");

test("the preferences panel is a labelled dialog", () => {
  assert.match(html, /id="preferences-panel" role="dialog" aria-label="Display preferences"/);
});

test("opening the preferences panel moves focus into it, and Escape closes it and returns focus", () => {
  assert.match(app, /preferencesPanel\.querySelector\("input, button"\)\?\.focus\(\)/);
  assert.match(app, /event\.key === "Escape" && !preferencesPanel\.hidden/);
});

test("the computer's reduce-motion setting is the default when nothing is saved", () => {
  assert.match(app, /prefers-reduced-motion: reduce/);
  assert.match(app, /savedRaw === null \? osReduced/);
});

test("selected buttons keep a visible keyboard focus outline", () => {
  assert.match(css, /\[aria-pressed="true"\]:focus-visible[^}]*outline: 3px solid/);
});

test("the intro video has a written text version", () => {
  assert.match(html, /class="video-transcript"/);
  assert.match(html, /Read a text version of this video/);
});

test("the Trust page no longer promises an undecided Guide or shows a stale review date", () => {
  assert.doesNotMatch(app, /Future Guide data handling is not decided/);
  assert.doesNotMatch(app, /reviewed in this preview: August 2026/);
});

test("Luna's consent and the Privacy page mention the AI providers behind the guide", () => {
  assert.match(read("luna/luna.js"), /by that service and the AI providers it uses/);
  assert.match(app, /ElevenLabs and the AI providers it uses/);
});
