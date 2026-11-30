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

const { quiz, recommend, validQuizAnswer } = globalThis.LuneuraHomeFlows;
const quizRoutes = ["coping", "reset", "plan", "communicate", "understand", "journal"];

test("the optional quiz has three skippable questions", () => {
  assert.equal(quiz.length, 3);
  for (const question of quiz) assert.ok(question.options.length >= 3);
  assert.equal(validQuizAnswer(0, "sensory"), true);
  assert.equal(validQuizAnswer(0, "diagnose-me"), false);
});

test("every answer combination lands on a real space and never a score", () => {
  for (const hardest of [undefined, ...quiz[0].options.map(o => o.id)]) {
    for (const energy of [undefined, ...quiz[1].options.map(o => o.id)]) {
      for (const wish of [undefined, ...quiz[2].options.map(o => o.id)]) {
        const result = recommend([hardest, energy, wish]);
        assert.ok(quizRoutes.includes(result.primary.route));
        if (result.secondary) assert.notEqual(result.secondary.route, result.primary.route);
        assert.equal(JSON.stringify(result).includes("score"), false);
      }
    }
  }
});

test("skipping every question still gives a gentle suggestion", () => {
  assert.ok(recommend([]).primary.route);
  assert.ok(recommend(null).primary.route);
});

test("very low energy leads with a pause when the problem is open-ended", () => {
  assert.equal(recommend(["drained", "low"]).primary.route, "reset");
  assert.equal(recommend(["starting", "low"]).primary.route, "reset");
  assert.equal(recommend(["words", "low"]).primary.route, "communicate");
});
