/**
 * Journal — real, isolated app component, five shots: privacy choice, blank
 * page, writing close-up (the quiet beat), sticker picker, finished entry.
 */
(function () {
  "use strict";
  window.DemoScenes = window.DemoScenes || {};
  const FR = window.FragmentRunner;

  const ENTRY_TEXT = "Hallway between 2nd and 3rd period got loud again today. Kept my headphones on until it thinned out — actually helped.";
  const KEEPSAKE_TEXT = "Headphones between classes — worth remembering.";

  window.DemoScenes.journal = {
    mount(container, director) {
      let cancelled = false;
      const inner = document.createElement("div");
      inner.className = "demo-scene-inner";
      container.appendChild(inner);

      const { stageEl, iframe } = FR.createFragment(inner);
      let removeStickerIsolation = null;

      (async () => {
        await FR.whenReady(iframe);
        if (cancelled) return;
        const doc = iframe.contentDocument;
        const win = iframe.contentWindow;

        await FR.prepareThenReveal(stageEl, async () => {
          (await FR.waitForTarget(doc, "css:[data-route='reflecthub']")).click();
          (await FR.waitForTarget(doc, "css:[data-route='journal']")).click();
          await FR.waitForTarget(doc, "css:.privacy-choice");
          FR.isolateShot(doc, ".privacy-choice", { maxWidth: "540px" });
        });
        if (cancelled) return;

        // ---- Shot A: privacy choice ----
        await FR.sleep(700);
        if (cancelled) return;
        await FR.clickReal(director, iframe, doc, "css:[data-journal-privacy='device']", { settle: 500, travel: 900, holdAfter: 700 });
        director.hideCursor();
        if (cancelled) return;

        // ---- Shot B: blank page opens ----
        await FR.cutTo(stageEl, doc, ".journal-page", { maxWidth: "560px" });
        if (cancelled) return;
        await FR.sleep(600);
        if (cancelled) return;
        await FR.clickReal(director, iframe, doc, "css:.journal-blank [data-action='journal-new']", { settle: 500, travel: 900, holdAfter: 500 });
        director.hideCursor();
        if (cancelled) return;

        // ---- Shot C: writing close-up, the quiet beat ----
        await FR.cutTo(stageEl, doc, ".journal-page", { maxWidth: "560px" });
        if (cancelled) return;
        await FR.sleep(500);
        if (cancelled) return;
        const textEl = await FR.waitForTarget(doc, "css:#journal-text");
        await FR.typeReal(win, textEl, ENTRY_TEXT, director.reducedMotion ? { baseDelay: 0, jitter: 0 } : {});
        if (cancelled) return;
        await FR.sleep(2000);
        if (cancelled) return;

        // ---- Shot D: sticker picker, isolated ----
        await (async () => {
          stageEl.style.transition = "opacity .4s ease";
          stageEl.style.opacity = "0";
          await FR.sleep(430);
          if (cancelled) return;
          const summary = await FR.waitForTarget(doc, "css:.journal-personalize-drawer summary");
          summary.click();
          FR.isolateShot(doc, ".journal-sticker-picker:not(.decoration-picker)", { maxWidth: "480px" });
          removeStickerIsolation = FR.injectStyle(doc, `.journal-sticker-picker.decoration-picker { display: none !important; }`);
          stageEl.style.opacity = "1";
          await FR.sleep(600);
        })();
        if (cancelled) return;
        await FR.clickReal(director, iframe, doc, "css:[data-add-journal-sticker='calm']", { settle: 500, travel: 850, holdAfter: 500 });
        director.hideCursor();
        if (cancelled) return;
        removeStickerIsolation?.();
        removeStickerIsolation = null;

        // ---- Shot E: finished entry, quiet hold, then a brief keepsake beat ----
        await FR.cutTo(stageEl, doc, ".journal-page", { maxWidth: "560px" });
        if (cancelled) return;
        await FR.sleep(2400);
        if (cancelled) return;

        await FR.clickReal(director, iframe, doc, "css:.journal-keepsake summary", { settle: 500, travel: 850, holdAfter: 500 });
        if (cancelled) return;
        const keepsakeEl = await FR.waitForTarget(doc, "css:[data-journal-keepsake-draft]");
        director.hideCursor();
        await FR.typeReal(win, keepsakeEl, KEEPSAKE_TEXT, director.reducedMotion ? { baseDelay: 0, jitter: 0 } : {});
        if (cancelled) return;
        await FR.sleep(700);
        if (cancelled) return;
        await FR.clickReal(director, iframe, doc, "css:[data-keep-journal-note]", { settle: 400, travel: 800, holdAfter: 1500 });
        director.hideCursor();
      })().catch((err) => { if (!cancelled) console.error("[demo] journal scene failed:", err); });

      return () => { cancelled = true; removeStickerIsolation?.(); };
    },
  };
})();
