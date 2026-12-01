import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const source = await readFile(new URL("../app.js", import.meta.url), "utf8");

test("journal still offers device and session-only privacy modes", () => {
  assert.match(source, /data-journal-privacy="device"/);
  assert.match(source, /data-journal-privacy="session"/);
  assert.match(source, /sessionJournalEntries/);
});

test("share builder does not automatically source full Journal entries", () => {
  const candidates = source.match(/function scrapbookCandidates\(\)\{[\s\S]*?\n\}/);
  assert.ok(candidates, "scrapbookCandidates() should exist");
  assert.doesNotMatch(candidates[0], /journal-entries|journalEntries/i, "share candidates must not read Journal entries");
  assert.match(source, /Nothing is selected by default/);
  assert.match(source, /Full Journal text never appears around the scrapbook automatically/);
});

test("local data can be exported and cleared", () => {
  assert.match(source, /data-action="export-data"/);
  assert.match(source, /data-action="clear-all-data"/);
  assert.match(source, /startsWith\("luneura-v4-"\)/);
});

test("persistent tools retain their established storage keys", () => {
  for (const key of ["luneura-v4-journal-entries", "luneura-v4-custom-flashcards", "luneura-v4-plan-days", "luneura-v4-kit"]) {
    assert.ok(source.includes(key), `missing ${key}`);
  }
});

test("escapeHTML neutralises markup in user text", () => {
  const def = source.match(/function escapeHTML\(value=""\)\{[^\n]*\}/);
  assert.ok(def, "escapeHTML should exist");
  const escapeHTML = new Function(`${def[0]}; return escapeHTML;`)();
  assert.equal(escapeHTML(`<img src=x onerror="a('b')">&`), "&lt;img src=x onerror=&quot;a(&#39;b&#39;)&quot;&gt;&amp;");
  assert.equal(escapeHTML("</textarea>"), "&lt;/textarea&gt;");
});

test("user-written text is escaped wherever it is rendered as HTML", () => {
  // Typed text (flashcards, journal pages, sticky notes, margin notes) must never be
  // interpolated raw: "<3" or "a <b> c" would otherwise break or rewrite the page.
  const raw = [
    /\$\{card\.(title|text)\}/,
    /\$\{c\.(title|text)\}/,
    /\$\{noteText\(/,
    /\$\{record\.note/,
    /\$\{\(?e(ntry)?\.text\s*(\|\||\}|\)|\.slice)/,
    /\$\{active\.text/,
    /\$\{readJSON\("luneura-v4-story-notes"/,
    /\$\{localStorage\.getItem\("luneura-v4-parent-notes"\)/,
  ];
  for (const pattern of raw) assert.doesNotMatch(source, pattern);
  assert.match(source, /cardName=escapeHTML\(card\.title\), cardText=escapeHTML\(card\.text\)/);
});

test("dark mode is an opt-in Make-this-easier switch saved on this device", async () => {
  const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
  const css = await readFile(new URL("../styles.css", import.meta.url), "utf8");
  assert.match(html, /<input type="checkbox" id="dark-mode"/);
  assert.match(html, /localStorage\.getItem\("luneura-v4-dark-mode"\) === "true"/);
  assert.match(source, /\["dark-mode", "dark-mode"\]/);
  assert.match(css, /html\.dark-mode \{ filter:/);
  assert.match(css, /html\.reduce-motion #scene-main\.scene-enter > \* \{ animation: none; \}/);
});
