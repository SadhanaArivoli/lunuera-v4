/**
 * Notice Patterns — real, isolated app component (see fragment-runner.js's
 * isolateShot), shown "lightly" per the brief: one prompt, one skip, then
 * straight to the summary and the kept confirmation. Mode/area selection
 * happens for real but hidden — the viewer's first view is already the
 * reflection prompt.
 */
(function () {
  "use strict";
  window.DemoScenes = window.DemoScenes || {};
  const FR = window.FragmentRunner;

  window.DemoScenes.noticePatterns = {
    mount(container, director) {
      let cancelled = false;
      const inner = document.createElement("div");
      inner.className = "demo-scene-inner";
      container.appendChild(inner);

      const { stageEl, iframe } = FR.createFragment(inner);

      (async () => {
        await FR.whenReady(iframe);
        if (cancelled) return;
        const doc = iframe.contentDocument;

        await FR.prepareThenReveal(stageEl, async () => {
          (await FR.waitForTarget(doc, "css:[data-route='reflecthub']")).click();
          (await FR.waitForTarget(doc, "css:[data-route='assessment']")).click();
          (await FR.waitForTarget(doc, "css:[data-pattern-mode='self']")).click();
          (await FR.waitForTarget(doc, "css:[data-pattern-area='sensory']")).click();
          await FR.waitForTarget(doc, "css:.pattern-reflect-wrap");
          FR.isolateShot(doc, ".pattern-reflect-wrap", { maxWidth: "620px" });
        });
        if (cancelled) return;

        // ---- Shot A: first prompt ----
        await FR.sleep(600);
        if (cancelled) return;
        await FR.clickReal(director, iframe, doc, "css:[data-pattern-response='familiar']", { settle: 500, travel: 950, holdAfter: 1300 });
        director.hideCursor();
        if (cancelled) return;

        // ---- Shot B: skip, then straight to summary ----
        await FR.cutTo(stageEl, doc, ".pattern-reflect-wrap", { maxWidth: "620px" });
        if (cancelled) return;
        await FR.sleep(500);
        if (cancelled) return;
        await FR.clickReal(director, iframe, doc, "css:[data-pattern-skip]", { settle: 500, travel: 900, holdAfter: 900 });
        if (cancelled) return;
        await FR.clickReal(director, iframe, doc, "css:[data-pattern-finish]", { settle: 500, travel: 850, holdAfter: 500 });
        director.hideCursor();
        if (cancelled) return;

        // ---- Shot C: summary, isolated to just the noticed item ----
        await FR.cutTo(stageEl, doc, ".pattern-noticed-list", { maxWidth: "540px" });
        if (cancelled) return;
        await FR.sleep(2400);
        if (cancelled) return;

        // ---- Shot D: keep it, hold on confirmation ----
        await FR.clickReal(director, iframe, doc, "css:[data-keep-pattern]", { settle: 400, travel: 850, holdAfter: 200 });
        if (cancelled) return;
        director.hideCursor();
        await FR.cutTo(stageEl, doc, ".pattern-noticed-list article", { maxWidth: "480px" });
        if (cancelled) return;
        await FR.sleep(2000);
      })().catch((err) => { if (!cancelled) console.error("[demo] notice-patterns scene failed:", err); });

      return () => { cancelled = true; };
    },
  };
})();
