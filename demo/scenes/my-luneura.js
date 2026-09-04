/**
 * My Luneura — prototype of the payoff scene. Proves the connective thread
 * this whole demo is built around: the reflection kept in "Reflect" and the
 * support kept in "Find what helps" reappear here, inside the book, with
 * the exact same real wording — so recognition does the work, not a
 * caption explaining it. Real scrapbook classes (.personal-scrapbook,
 * .sb-tabs, .sb-binding, .sb-bookmark, .sb-cover, .field-piece) throughout.
 *
 * This is a focused prototype, not the full My Luneura scene from the
 * approved storyboard (no Journal-privacy-boundary beat, no Share beat
 * yet) — scoped to answering one question: does the "things you kept
 * appear here" connection actually read as intended.
 */
(function () {
  "use strict";
  window.DemoScenes = window.DemoScenes || {};
  const C = window.Compose;

  // Real My Luneura has 8 tabs (Cover/Planner/Journal/Supports/Flashcards/
  // Saved/Noticed/Share) — real .sb-tabs is built to scroll (overflow-x:
  // auto) inside the full-width live page. At this book's compact 480px
  // width, 8 real tab labels (with "Flashcards" the longest) don't fit and
  // just get cut off mid-word at the edge with no scroll affordance,
  // reading as broken rather than "there's more, scroll for it". Showing
  // a shorter, real subset — still exactly the real section names, not
  // invented ones — fits cleanly instead of showing a mangled label.
  const LABELS = ["Cover", "Journal", "Supports", "Noticed", "Share"];
  const NOTICED_ITEM = { source: "Thing I noticed", title: "Sensory environments", text: "Busy or unpredictable places can take more energy than other people realize." };
  const SUPPORT_ITEM = { source: "Support kit", title: "Noise-canceling headphones", text: "Kept because it actually helped — loud, unpredictable environments." };

  function tabs(activeLabel) {
    return `<nav class="sb-tabs" aria-label="My Luneura sections" style="padding-left:0.6rem;">${LABELS.map((l) => `<button style="padding:0.55rem 0.65rem; font-size:0.7rem;" aria-current="${l === activeLabel ? "page" : "false"}">${l}</button>`).join("")}</nav>`;
  }
  function binding() {
    // Real .sb-binding is sized for a full-length live scrapbook page (9
    // rings need ~590px of book height). Our composition only ever shows a
    // single small card, so a matching real min-height (720px on
    // .sb-paper, 590px on .sb-cover) would push the book far taller than
    // this scene's frame — that's what was shoving .sb-tabs above the
    // visible area on page-turns. Fewer rings + explicit min-height
    // overrides below keep the book compact and everything on-screen.
    return `<div class="sb-binding" aria-hidden="true">${Array.from({ length: 6 }, () => "<i></i>").join("")}</div>`;
  }

  window.DemoScenes.myLuneura = {
    mount(container, director) {
      let cancelled = false;
      const inner = document.createElement("div");
      inner.className = "demo-scene-inner";
      inner.style.cssText = "position:relative; width:min(1000px,92vw); height:min(700px,84vh); display:flex; align-items:center; justify-content:center;";
      container.appendChild(inner);

      (async () => {
        // ---- Cover ----
        // riseIn() drives its animation through `transform`, which would
        // silently overwrite a static transform set on the same element —
        // that was quietly cancelling this book's intended 1.15x scale
        // (it never actually appeared larger). Split them: the outer wrap
        // holds the static scale, riseIn animates the book itself.
        // Scale kept modest (was 1.15, at 680px wide — tall enough with the
        // binding + cover text that it could exceed the viewport height on
        // shorter windows and get clipped by .demo-stage's overflow:hidden
        // at the edge). Smaller footprint, comfortable margin.
        const bookWrap = document.createElement("div");
        bookWrap.style.cssText = "transform:scale(1.05); transform-origin:center center;";
        const book = document.createElement("div");
        book.className = "personal-scrapbook cover-linen accent-terracotta paper-warm type-editorial tabs-paper tape-linen bookmark-coral";
        // Narrower + taller than the earlier compact pass: at 600px wide by
        // ~460px tall it read as a squat square, not a book. This is closer
        // to a real book's proportions (taller than wide).
        book.style.cssText = "width:min(480px,68vw);";
        book.innerHTML = `
          ${binding()}
          <span class="sb-bookmark" aria-hidden="true"></span>
          <main class="sb-paper" style="min-height:560px; padding:32px 34px;">
            <section class="sb-cover" style="min-height:340px;">
              <div class="sb-cover-mark">LUNEURA · PRIVATE BOOK</div>
              <h2 style="font-size:2.1rem; line-height:1.05; margin:0.9rem 0 0.6rem;">My Luneura</h2>
              <p style="font-size:0.95rem; max-width:30ch;">My private planner, scrapbook, and collection</p>
            </section>
          </main>
        `;
        // 450ms head start for the outer scene-crossfade before this
        // element's own rise-in begins — same reasoning as the other two
        // scenes' heading fix.
        C.riseIn(book, 450);
        bookWrap.appendChild(book);
        inner.appendChild(bookWrap);
        director.setCaption({ title: "Everything you kept collects here." });
        await C.sleep(2600);
        if (cancelled) return;
        director.clearCaption();
        await C.sleep(600);
        if (cancelled) return;

        // ---- Turn to Noticed: the reflection kept earlier reappears ----
        const paper = book.querySelector(".sb-paper");
        paper.style.transition = "opacity .4s ease";
        paper.style.opacity = "0";
        await C.sleep(430);
        if (cancelled) return;
        book.querySelector(".sb-tabs")?.remove();
        book.insertAdjacentHTML("afterbegin", tabs("Noticed"));
        paper.innerHTML = `
          <div class="my-scrapbook-board" style="padding:36px;">
            <article class="field-piece type-noticed" style="--piece-tilt:-1deg;">
              <span>${NOTICED_ITEM.source}</span>
              <h3 style="font-size:1.05rem;">${NOTICED_ITEM.title}</h3>
              <p style="font-size:0.92rem; line-height:1.5;">${NOTICED_ITEM.text}</p>
            </article>
          </div>
        `;
        paper.style.opacity = "1";
        await C.sleep(2600);
        if (cancelled) return;

        // ---- Turn to Supports: the kit item kept earlier reappears ----
        paper.style.opacity = "0";
        await C.sleep(430);
        if (cancelled) return;
        book.querySelector(".sb-tabs")?.remove();
        book.insertAdjacentHTML("afterbegin", tabs("Supports"));
        paper.innerHTML = `
          <div class="my-scrapbook-board" style="padding:36px;">
            <article class="field-piece type-support" style="--piece-tilt:1deg;">
              <span>${SUPPORT_ITEM.source}</span>
              <h3 style="font-size:1.05rem;">${SUPPORT_ITEM.title}</h3>
              <p style="font-size:0.92rem; line-height:1.5;">${SUPPORT_ITEM.text}</p>
            </article>
          </div>
        `;
        paper.style.opacity = "1";
        await C.sleep(2600);
        if (cancelled) return;

        // ---- Quick, satisfying preset cycle ----
        director.setCaption({ title: "The book looks the way you choose." });
        const presets = ["cover-cloth accent-seaglass", "cover-warm accent-plum", "cover-linen accent-terracotta"];
        for (const preset of presets) {
          if (cancelled) return;
          await C.sleep(750);
          book.className = `personal-scrapbook ${preset} paper-warm type-editorial tabs-paper tape-linen bookmark-coral`;
        }
        director.clearCaption();
        await C.sleep(1400);
      })().catch((err) => { if (!cancelled) console.error("[demo] my-luneura scene failed:", err); });

      return () => { cancelled = true; };
    },
  };
})();
