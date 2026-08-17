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
  assert.match(source, /Your private Journal is not available here/);
  assert.match(source, /journal pages.*never appears around the scrapbook automatically/is);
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
