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

test("the main menu, footer and audience row are real links you can open in a new tab", () => {
  for (const route of ["reflecthub", "supporthub", "understandhub", "organizehub", "profile", "resources", "trust"]) {
    assert.match(html, new RegExp(`<a [^>]*href="#${route}" data-route="${route}"`), `header link for ${route}`);
  }
  for (const route of ["privacy", "terms", "accessibility", "research"]) {
    assert.match(html, new RegExp(`<a href="#${route}" data-route="${route}">`), `footer link for ${route}`);
  }
  assert.match(html, /<a class="brand" href="#home"/);
  for (const route of ["parents", "teachers", "clinicians"]) {
    assert.match(app, new RegExp(`<a href="#${route}" data-route="${route}">`), `audience link for ${route}`);
  }
});

test("links go to the page normally, but Ctrl, Cmd, Shift and middle click open a new tab", () => {
  assert.match(app, /if \(routeButton\.tagName === "A"\) event\.preventDefault\(\);/);
  assert.match(app, /event\.ctrlKey \|\| event\.metaKey \|\| event\.shiftKey/);
  assert.match(app, /document\.addEventListener\("auxclick"/);
});

test("other buttons that go to a page are announced as links, and the current page is marked", () => {
  assert.match(app, /button\[data-route\]:not\(\[role\]\)/);
  assert.match(app, /setAttribute\("aria-current", "page"\)/);
});

test("the home page headings stay in order", () => {
  assert.match(app, /<h2 class="visually-hidden">What your scrapbook can hold<\/h2>/);
});

test("the link menu keeps its phone layout: centered labels, Trust hidden in the header, audience row after the hero", () => {
  assert.match(css, /\.site-header nav a \{ display: block; text-align: center; \}/);
  assert.match(css, /@media \(max-width: 900px\) \{ \.site-header a\.nav-trust-link \{ display: none; \} \}/);
  assert.match(css, /@media \(max-width: 1100px\) \{ \.home-audiences \{ order: 3; \} \}/);
});
