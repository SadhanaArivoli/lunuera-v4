import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = p => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const app = read("app.js");
const css = read("styles.css");
const html = read("index.html");
const readme = read("README.md");

const luminance = hex => {
  const [r, g, b] = hex.replace("#", "").match(/../g).map(h => parseInt(h, 16) / 255).map(v => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (a, b) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

test("number badges in calmer-colors mode have readable contrast", () => {
  const ink = css.match(/--ink:\s*(#[0-9a-f]{6})/i)[1];
  const badge = css.match(/html\.calmer-colors \{ --sea-glass: (#[0-9a-f]{6}); \}/i)[1];
  assert.ok(ratio(ink, badge) >= 4.5, `ink ${ink} on ${badge} is ${ratio(ink, badge).toFixed(2)}:1`);
});

test("the preferences button text and icon use readable colors", () => {
  assert.match(css, /\.preferences span:not\(\[aria-hidden\]\) \{ color: var\(--ink\); \}/);
  const icon = css.match(/\.preferences span\[aria-hidden="true"\] \{ color: (#[0-9a-f]{6}); \}/i)[1];
  assert.ok(ratio(icon, "#fffaf2") >= 4.5, `icon ${icon} is ${ratio(icon, "#fffaf2").toFixed(2)}:1 on the button`);
});

test("an unfinished check-in is saved for the tab and restored after a reload", () => {
  assert.match(app, /const CHECKIN_PROGRESS_KEY = "luneura-v4-checkin-progress";/);
  assert.match(app, /function assessment\(\)\{\n  saveCheckinProgress\(\);/);
  assert.match(app, /sessionRemove\(CHECKIN_PROGRESS_KEY\); sessionJournalEntries=\[\];/);
  assert.match(app, /let patternState = loadCheckinProgress\(\) \|\|/);
});

test("saved check-in progress is validated before it is trusted", () => {
  const start = app.indexOf("function loadCheckinProgress()");
  const end = app.indexOf("function saveCheckinProgress()");
  const source = app.slice(start, end);
  const make = stored => new Function("sessionGet", "AGE_GROUPS", "assessmentQuestions", "CHECKIN_PROGRESS_KEY", `${source}; return loadCheckinProgress();`)(
    () => stored, { adult_18_plus: { mode: "self" }, child_8_12: { mode: "together" } }, () => new Array(35).fill(0), "k");
  const good = make(JSON.stringify({ mode: "self", ageGroup: "adult_18_plus", index: 3, answers: { 0: 2, 1: 4, 2: 0 } }));
  assert.equal(good.step, "questions");
  assert.equal(good.index, 3);
  assert.deepEqual(good.answers, { 0: 2, 1: 4, 2: 0 });
  assert.equal(make(null), null);
  assert.equal(make("{not json"), null);
  assert.equal(make(JSON.stringify({ mode: "self", ageGroup: "nope", index: 1, answers: {} })), null);
  assert.equal(make(JSON.stringify({ mode: "together", ageGroup: "adult_18_plus", index: 1, answers: {} })), null);
  assert.equal(make(JSON.stringify({ mode: "self", ageGroup: "adult_18_plus", index: 99, answers: {} })), null);
  assert.equal(make(JSON.stringify({ mode: "self", ageGroup: "adult_18_plus", index: 1, answers: [1, 2] })), null);
  const messy = make(JSON.stringify({ mode: "self", ageGroup: "adult_18_plus", index: 2, answers: { 0: 9, 1: "x", 2: 3, 99: 1, a: 2 } }));
  assert.deepEqual(messy.answers, { 2: 3 });
});

test("the parents, teachers, clinicians and legal pages can be printed", () => {
  assert.match(css, /@media print \{\n  body:is\(\[data-current-route="parents"\]/);
  assert.match(css, /\.print-only \{ display: none; \}/);
  assert.match(css, /body\[data-current-route="parents"\] \.print-only \{ display: block !important; \}/);
  assert.match(app, /data-action='print-page'/);
  const buttons = app.match(/data-action="print-page"/g) || [];
  assert.ok(buttons.length >= 4, `expected print buttons on 4 page types, found ${buttons.length}`);
  assert.match(app, /class="print-only"><h2>Shared support sheet<\/h2>/);
});

test("supported browsers are stated, and old browsers and missing JavaScript are handled", () => {
  assert.match(readme, /## Browser support/);
  assert.match(readme, /Chrome and Edge 111 or newer, Firefox 121 or newer, and Safari 16\.4 or newer/);
  assert.match(app, /Chrome and Edge 111 or newer, Firefox 121 or newer, and Safari 16\.4 or newer/);
  assert.match(app, /CSS\.supports\("color: color-mix\(in srgb, red, blue\)"\)/);
  assert.match(html, /<noscript>/);
});
