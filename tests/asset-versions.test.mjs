import assert from "node:assert/strict";
import test from "node:test";
import { PAGES, stamp } from "../tools/stamp-versions.mjs";

test("cache-busting ?v= stamps match file contents (run `npm run stamp` after editing)", () => {
  for (const page of PAGES) assert.deepEqual(stamp(page).stale, [], `stale stamps in ${page}`);
});
