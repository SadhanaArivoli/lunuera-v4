import assert from "node:assert/strict";
import test from "node:test";

await import("../home-flows.js");
const { choices, panels, panel, validChoice } = globalThis.LuneuraHomeFlows;

test("homepage exposes exactly five plain-language starting points", () => {
  assert.equal(choices.length, 5);
  assert.deepEqual(choices.map(choice => choice.id), ["overwhelmed", "words", "understand", "unload", "unsure"]);
});

test("each starting point narrows to no more than five actions", () => {
  for (const choice of choices) {
    assert.ok(panels[choice.id].actions.length >= 3);
    assert.ok(panels[choice.id].actions.length <= 5);
  }
});

test("overwhelm prioritizes action routes rather than information", () => {
  const routes = panel("overwhelmed").actions.map(action => action.route);
  assert.ok(routes.includes("reset"));
  assert.ok(routes.includes("coping"));
  assert.ok(routes.includes("communicate"));
  assert.ok(!routes.includes("research"));
  assert.ok(!routes.includes("understand"));
});

test("the uncertain path labels the Guide as in development", () => {
  const guide = panel("unsure").actions.find(action => action.route === "guide");
  assert.equal(guide.development, true);
  assert.match(guide.detail, /not a working chatbot/i);
});

test("invalid choices do not create a panel", () => {
  assert.equal(validChoice("diagnose-me"), false);
  assert.equal(panel("diagnose-me"), null);
});
