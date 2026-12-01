import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const read = p => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const html = read("index.html");
const css = read("styles.css");
const app = read("app.js");
const { shouldTranslateText } = require("../page-translate.js");

test("page translation skips names, emails, links, dates and tiny labels, and accepts real sentences", () => {
  for (const skip of ["Sun", "Mon", "Nov", "Luneura", "Luna", "ElevenLabs", "sahar.jahanikia@asdrp.org", "https://example.org", "29", "M", "OK", "01", "  "]) {
    assert.equal(shouldTranslateText(skip), false, `should skip "${skip}"`);
  }
  for (const keep of ["Understand yourself.", "Planning", "Add a small note to the selected day", "Your things are still here."]) {
    assert.equal(shouldTranslateText(keep), true, `should translate "${keep}"`);
  }
});

test("translation runs on the device and never sends the page address to a translation website", () => {
  assert.doesNotMatch(html, /translate\.google\.com/);
  assert.doesNotMatch(read("page-translate.js"), /translate\.google|fetch\(|XMLHttpRequest|sendBeacon/);
  assert.match(read("page-translate.js"), /window\.Translator\.create/);
});

test("the language buttons start translation and the page-translate script is loaded", () => {
  assert.match(html, /<script src="page-translate\.js\?v=[0-9a-f]+"><\/script>/);
  assert.match(app, /window\.PageTranslate\.setLanguage\(currentLanguage\)/);
  assert.match(app, /window\.PageTranslate\.init\(currentLanguage\)/);
});

test("the translator is created straight from the click so the browser allows a language download", () => {
  const source = read("page-translate.js");
  const fn = source.slice(source.indexOf("function getTranslator"), source.indexOf("async function translateNode"));
  assert.match(fn, /window\.Translator\.create\(/);
  assert.doesNotMatch(fn.slice(0, fn.indexOf("window.Translator.create(")), /await/);
});

test("the home page uses the original type: capital labels and tracking are not forced off", () => {
  assert.doesNotMatch(css, /text-transform: none !important; letter-spacing: normal !important;/);
  assert.doesNotMatch(css, /font-style: normal;\s*\}\s*h1, h2, h3/);
  assert.doesNotMatch(css, /font-size: clamp\(40px, 5\.2vw, 60px\); font-weight: 600/);
});

test("headline lines have room so they do not crowd", () => {
  assert.match(css, /\.home-intro h1 \{ line-height: 1\.12 !important; \}/);
  assert.match(css, /#scene-main \.exp-head h1 \{ line-height: 1\.12; \}/);
});
