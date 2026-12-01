import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const app = readFileSync(new URL("../app.js", import.meta.url), "utf8");
const start = app.indexOf("// ---- storage helpers");
const end = app.indexOf("// ---- Intentional personal knowledge");
assert.ok(start > -1 && end > start, "storage helper block not found");
const helperSource = app.slice(start, end);

const build = (local, session) =>
  new Function("localStorage", "sessionStorage", `${helperSource}; return { storageGet, storageSet, storageRemove, storageKeys, sessionGet, sessionSet, sessionRemove, readJSON, writeJSON };`)(local, session);

const fakeStore = () => {
  const m = new Map();
  return {
    getItem: k => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => void m.set(k, String(v)),
    removeItem: k => void m.delete(k),
    get length() { return m.size; },
    _map: m,
    ...Object.fromEntries([]),
  };
};
// A store whose every access throws, like a browser that blocks site data.
const blocked = () => new Proxy({}, { get() { throw new DOMException("blocked", "SecurityError"); }, ownKeys() { throw new DOMException("blocked", "SecurityError"); } });

test("the site's storage helpers work when the browser blocks storage", () => {
  const s = build(blocked(), blocked());
  assert.equal(s.storageGet("luneura-v4-language"), null);
  s.storageSet("luneura-v4-plan", "Water the plant");
  assert.equal(s.storageGet("luneura-v4-plan"), "Water the plant");
  assert.ok(s.storageKeys().includes("luneura-v4-plan"));
  s.storageRemove("luneura-v4-plan");
  assert.equal(s.storageGet("luneura-v4-plan"), null);
  s.sessionSet("luneura-v4-journal-session", "true");
  assert.equal(s.sessionGet("luneura-v4-journal-session"), "true");
  s.sessionRemove("luneura-v4-journal-session");
  assert.equal(s.sessionGet("luneura-v4-journal-session"), null);
});

test("saved JSON round-trips even when storage is blocked", () => {
  const s = build(blocked(), blocked());
  s.writeJSON("luneura-v4-kit-items", ["headphones"]);
  assert.deepEqual(s.readJSON("luneura-v4-kit-items", []), ["headphones"]);
});

test("with working storage, data goes to the real store", () => {
  const local = fakeStore();
  const s = build(local, fakeStore());
  s.storageSet("luneura-v4-plan", "x");
  assert.equal(local._map.get("luneura-v4-plan"), "x");
});

test("readJSON returns the fallback when saved data has the wrong shape", () => {
  const local = fakeStore();
  const s = build(local, fakeStore());
  local.setItem("a", "{}");
  local.setItem("b", "123");
  local.setItem("c", '["x"]');
  local.setItem("d", "{not json");
  local.setItem("e", '"text"');
  local.setItem("f", "null");
  assert.deepEqual(s.readJSON("a", []), []);
  assert.deepEqual(s.readJSON("b", []), []);
  assert.deepEqual(s.readJSON("c", {}), {});
  assert.deepEqual(s.readJSON("d", []), []);
  assert.equal(s.readJSON("e", ""), "text");
  assert.equal(s.readJSON("b", ""), "");
  assert.deepEqual(s.readJSON("f", []), []);
  assert.deepEqual(s.readJSON("c", []), ["x"]);
  assert.deepEqual(s.readJSON("a", {}), {});
});

test("app.js touches localStorage and sessionStorage only inside the helper block", () => {
  const outside = app.slice(0, start) + app.slice(end);
  assert.doesNotMatch(outside, /\blocalStorage\b/);
  assert.doesNotMatch(outside, /\bsessionStorage\b/);
});

test("the support kit only keeps ids that exist", () => {
  assert.match(app, /readJSON\("luneura-v4-kit-items", \[\]\)\.filter\(id => KIT_ITEMS\.some\(item => item\.id === id\)\)/);
});

test("saved plan text is escaped on the Plan page", () => {
  assert.match(app, /<strong>\$\{escapeHTML\(nowTask\)\}<\/strong>/);
  assert.match(app, /data-plan-now="\$\{i\}">\$\{escapeHTML\(t\)\}<\/button>/);
  assert.match(app, /data-plan-later="\$\{i\}">\$\{escapeHTML\(t\)\}<\/button>/);
  assert.doesNotMatch(app, /<strong>\$\{nowTask\}<\/strong>/);
});

test("the journal ignores saved entries that are not a list", () => {
  assert.match(app, /if \(entries !== null && !Array\.isArray\(entries\)\) entries = null;/);
});

test("the journal skips saved entries that are not objects", () => {
  assert.match(app, /return entries\.filter\(entry => entry && typeof entry === "object"\);/);
});
