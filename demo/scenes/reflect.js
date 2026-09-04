/**
 * "Reflect in your own way." — Journal (anchor), a light Notice Patterns
 * beat, and a brief Guide/chatbot beat. Real classes and real copy
 * throughout; Guide stays honest about being a simple rule-based chat, not
 * AI, matching the real product's own framing rather than overselling it.
 */
(function () {
  "use strict";
  window.DemoScenes = window.DemoScenes || {};
  const C = window.Compose;

  const ENTRY_TEXT = "Hallway between 2nd and 3rd period got loud again today. Kept my headphones on until it thinned out — actually helped.";

  function heading(text) {
    const h = document.createElement("h2");
    h.textContent = text;
    h.style.cssText = "margin:0 0 8px; font-family:var(--font-display); font-weight:400; font-size:clamp(30px,3.6vw,46px); color:var(--ink); text-align:center;";
    return h;
  }

  window.DemoScenes.reflect = {
    mount(container, director) {
      let cancelled = false;
      const inner = document.createElement("div");
      inner.className = "demo-scene-inner";
      inner.style.cssText = "position:relative; width:min(1100px,94vw); height:min(680px,84vh);";
      container.appendChild(inner);
      const layer = document.createElement("div");
      layer.style.cssText = "position:absolute; inset:0; display:flex; align-items:center; justify-content:center;";
      inner.appendChild(layer);

      (async () => {
        // ---- group heading ----
        const h = heading("Reflect in your own way.");
        h.className = "demo-rise";
        // Same fix as find-what-helps.js: let the outer scene-crossfade get
        // a head start before this element's own rise-in animation begins,
        // instead of both starting at the exact same instant.
        h.style.animationDelay = ".45s";
        layer.appendChild(h);
        await C.sleep(2600);
        if (cancelled) return;
        C.fadeOut(h, 500);
        await C.sleep(600);
        h.remove();
        if (cancelled) return;

        // ================= JOURNAL (anchor) =================
        director.setCaption({ title: "Write it down, privately.", detail: "Nothing is scored, interpreted, or sent anywhere." });
        layer.innerHTML = "";
        const privacyWrap = document.createElement("aside");
        privacyWrap.className = "privacy-choice";
        privacyWrap.style.cssText = "max-width:520px; transform:scale(1.1);";
        privacyWrap.innerHTML = `
          <span class="privacy-choice-tab">Before private writing</span>
          <h2>Where should this journal live?</h2>
          <p>Device saving uses this browser profile. If other people use the same profile, they may be able to open your writing.</p>
          <div>
            <button class="primary-action" id="rf-device"><strong>Save on this device</strong><small>Keep entries after this tab closes</small></button>
            <button class="text-action">Use without saving</button>
          </div>
        `;
        C.riseIn(privacyWrap, 0);
        layer.appendChild(privacyWrap);
        await C.sleep(1600);
        if (cancelled) return;
        director.clearCaption();
        await C.clickLocal(director, privacyWrap.querySelector("#rf-device"), () => {}, { travel: 850, holdAfter: 400 });
        director.hideCursor();
        if (cancelled) return;
        C.fadeOut(privacyWrap, 450);
        await C.sleep(600);
        if (cancelled) return;

        layer.innerHTML = "";
        const pageWrap = document.createElement("div");
        pageWrap.className = "journal-page";
        pageWrap.style.cssText = "position:relative; width:min(660px,88vw); min-height:400px; padding:42px 46px;";
        pageWrap.innerHTML = `
          <div class="scrap-note"><span>no perfect words needed</span></div>
          <div class="journal-page-head"><span>Aug 24, 2026</span></div>
          <p id="rf-entry-text" style="margin:24px 0 0; padding-right:130px; font-size:20px; line-height:1.75; color:var(--ink); min-height:140px;"></p>
        `;
        C.riseIn(pageWrap, 0);
        layer.appendChild(pageWrap);
        await C.sleep(900);
        if (cancelled) return;

        const textEl = pageWrap.querySelector("#rf-entry-text");
        await C.typewriteInto(textEl, ENTRY_TEXT, director.reducedMotion ? { baseDelay: 0, jitter: 0 } : {});
        if (cancelled) return;
        await C.sleep(700);
        if (cancelled) return;

        // one sticker appears (real journal-sticker icon, not emoji)
        const sticker = document.createElement("span");
        sticker.innerHTML = C.icon("moon", { size: 28 });
        sticker.style.cssText = "position:absolute; top:18px; right:60px; color:#8a8271; opacity:0; transform:scale(.5) rotate(-8deg); transition:opacity .5s ease, transform .6s cubic-bezier(.34,1.56,.64,1);";
        pageWrap.appendChild(sticker);
        await C.sleep(150);
        sticker.style.opacity = "1";
        sticker.style.transform = "scale(1) rotate(-8deg)";
        await C.sleep(2200);
        if (cancelled) return;
        C.fadeOut(pageWrap, 450);
        await C.sleep(650);
        if (cancelled) return;

        // ================= NOTICE PATTERNS (light) =================
        director.setCaption({ title: "Notice a pattern — no score.", detail: "A few familiar experiences, never a diagnosis." });
        layer.innerHTML = "";
        const npWrap = document.createElement("div");
        npWrap.style.cssText = "display:flex; gap:52px;";
        const cardsData = [
          { text: "Busy or unpredictable places can take more energy than other people realize.", response: "Familiar" },
          { text: "After a noisy or demanding day, I sometimes need quiet before I can talk, decide things, or do anything else.", response: "Skip this" },
        ];
        const cardEls = cardsData.map((c, i) => {
          const card = document.createElement("article");
          card.className = "pattern-card";
          card.style.cssText = "width:320px; padding:28px;";
          card.innerHTML = `<span class="pattern-paperclip"></span><h1 style="font-size:19px;">${c.text}</h1><p style="margin-top:16px; font-size:13px; color:var(--muted);">${c.response}</p>`;
          npWrap.appendChild(card);
          C.riseIn(card, i * 260);
          return card;
        });
        layer.appendChild(npWrap);
        await C.sleep(2000);
        if (cancelled) return;
        director.clearCaption();
        await C.sleep(1000);
        if (cancelled) return;
        cardEls.forEach((c) => { c.style.transition = "opacity .4s ease"; c.style.opacity = ".4"; });
        cardEls[0].style.opacity = "1";
        cardEls[0].style.outline = "2px solid #af4f2c";
        await C.sleep(900);
        if (cancelled) return;
        C.fadeOut(npWrap, 450);
        await C.sleep(650);
        if (cancelled) return;

        layer.innerHTML = "";
        const summary = document.createElement("article");
        summary.style.cssText = "width:min(520px,88vw); background:#fffaf1; border-radius:20px; padding:38px 42px; box-shadow:0 20px 44px -28px rgba(51,42,34,.4);";
        summary.innerHTML = `
          <span style="color:#af4f2c; font-weight:700; font-size:13px; letter-spacing:.08em; text-transform:uppercase;">Familiar</span>
          <p style="margin:10px 0 0; font-size:18px; line-height:1.6; color:var(--ink);">Busy or unpredictable places can take more energy than other people realize.</p>
          <p style="margin-top:16px; font-size:13.5px; color:var(--muted);">Not a diagnosis, score, or explanation of why it happens.</p>
        `;
        C.riseIn(summary, 0);
        layer.appendChild(summary);
        await C.sleep(2600);
        if (cancelled) return;
        C.fadeOut(summary, 450);
        await C.sleep(650);
        if (cancelled) return;

        // ================= GUIDE / CHATBOT (brief, honest) =================
        director.setCaption({ title: "Or just ask.", detail: "A simple chat helper, not a substitute for real support." });
        layer.innerHTML = "";
        const guideWrap = document.createElement("div");
        guideWrap.style.cssText = "width:min(500px,86vw); display:flex; flex-direction:column; gap:14px; transform:scale(1.08);";
        guideWrap.innerHTML = `<p style="text-align:center; font-size:11px; letter-spacing:.1em; text-transform:uppercase; color:var(--muted); margin:0 0 6px;">Luneura Guide · rule-based, not AI</p>`;
        C.riseIn(guideWrap, 0);
        layer.appendChild(guideWrap);
        await C.sleep(1100);
        if (cancelled) return;
        director.clearCaption();

        const userBubble = document.createElement("div");
        userBubble.className = "guide-bubble guide-bubble-user";
        userBubble.innerHTML = `<p>I'm not sure what I need right now.</p>`;
        guideWrap.appendChild(userBubble);
        C.riseIn(userBubble, 0);
        await C.sleep(1100);
        if (cancelled) return;

        const guideBubble = document.createElement("div");
        guideBubble.className = "guide-bubble guide-bubble-guide";
        guideBubble.innerHTML = `<span class="guide-avatar">◐</span><div><p id="rf-guide-text"></p></div>`;
        guideWrap.appendChild(guideBubble);
        C.riseIn(guideBubble, 0);
        await C.sleep(500);
        if (cancelled) return;
        await C.typewriteInto(guideBubble.querySelector("#rf-guide-text"), "That's okay to not know yet. Want to notice a pattern, write something down, or just look at what's here?", director.reducedMotion ? { baseDelay: 0, jitter: 0 } : { baseDelay: 18, jitter: 20 });
        if (cancelled) return;
        await C.sleep(2200);
        if (cancelled) return;
        C.fadeOut(guideWrap, 450);
        await C.sleep(500);
      })().catch((err) => { if (!cancelled) console.error("[demo] reflect scene failed:", err); });

      return () => { cancelled = true; };
    },
  };
})();
