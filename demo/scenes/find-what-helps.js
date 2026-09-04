/**
 * "Find what helps." — one group scene, four features under it:
 * Support Kit (anchor, most time), Calm Reset, Communicate, Soundscapes.
 * Real CSS classes, real copy, real icons (from app.js's itemIcon() set,
 * not emoji). Each sub-beat opens with a brief connective caption — a
 * short conceptual line, not a feature label — so the sequence reads as
 * one story ("different ways to find what helps") rather than an
 * unexplained list of unrelated tools.
 */
(function () {
  "use strict";
  window.DemoScenes = window.DemoScenes || {};
  const C = window.Compose;

  const KIT_ITEM = {
    id: "headphones", name: "Noise-canceling headphones",
    what: "Over-ear headphones that reduce background sound.",
    when: "Loud, unpredictable, or crowded environments.",
    evidence: "Widely used sensory accommodation; strong anecdotal and clinical-practice support, though rigorous controlled studies are limited.",
    caution: "Can make it harder to hear speech or hazards — consider transparency-mode options where safety matters.",
  };
  const OTHER_TILES = [
    { id: "earplugs", name: "Earplugs" },
    { id: "stim", name: "A stim or fidget item" },
    { id: "weighted", name: "A weighted lap pad" },
  ];
  const COMM_CARDS = [
    ["Ask for an adjustment", "I would be able to participate more fully if we could adjust this. What I need is…"],
    ["I need more time", "I know this matters. I need more time before I can answer."],
  ];
  const TILE_TINTS = ["#fdf3e4", "#e7efdc", "#f6ecc8", "#f7e3dc"];

  function heading(text) {
    const h = document.createElement("h2");
    h.textContent = text;
    h.style.cssText = "margin:0 0 8px; font-family:var(--font-display); font-weight:400; font-size:clamp(30px,3.6vw,46px); color:var(--ink); text-align:center;";
    return h;
  }

  function tileEl(item, tintIndex) {
    const btn = document.createElement("button");
    btn.className = "kit-item";
    btn.style.cssText = `width:190px; background:${TILE_TINTS[tintIndex % TILE_TINTS.length]}; padding:16px 18px; border-radius:16px;`;
    btn.innerHTML = `<span class="kit-item-icon">${C.icon(item.id)}</span><span class="kit-item-name" style="font-size:14.5px;">${item.name}</span>`;
    return btn;
  }

  window.DemoScenes.findWhatHelps = {
    mount(container, director) {
      let cancelled = false;
      const inner = document.createElement("div");
      inner.className = "demo-scene-inner";
      inner.style.cssText = "position:relative; width:min(1120px,94vw); height:min(680px,84vh);";
      container.appendChild(inner);
      const layer = document.createElement("div");
      layer.style.cssText = "position:absolute; inset:0; display:flex; align-items:center; justify-content:center;";
      inner.appendChild(layer);

      (async () => {
        // ---- group heading ----
        const h = heading("Find what helps.");
        h.className = "demo-rise";
        // The outer scene-crossfade (blur/scale/opacity) doesn't even start
        // until ~20ms after mount and takes ~1.1s — starting this element's
        // own rise-in animation at the same instant as mount (no delay)
        // meant two independent motions were competing for that whole
        // second, which read as choppy. Give the crossfade a head start.
        h.style.animationDelay = ".45s";
        layer.appendChild(h);
        await C.sleep(2600);
        if (cancelled) return;
        C.fadeOut(h, 500);
        await C.sleep(600);
        h.remove();
        if (cancelled) return;

        // ================= SUPPORT KIT (anchor) =================
        director.setCaption({ title: "Explore what might help." });
        layer.innerHTML = "";
        const kitWrap = document.createElement("div");
        kitWrap.style.cssText = "display:flex; align-items:center; gap:64px; justify-content:center;";
        layer.appendChild(kitWrap);

        // Tiles float in a loose 2x2 arrangement with real breathing room —
        // not a dense list.
        const shelf = document.createElement("div");
        shelf.style.cssText = "display:grid; grid-template-columns:repeat(2,1fr); gap:20px; width:420px;";
        const allTiles = [KIT_ITEM, ...OTHER_TILES];
        const tileEls = allTiles.map((item, i) => {
          const btn = tileEl(item, i);
          btn.style.transform = `rotate(${i % 2 ? 1.5 : -1.5}deg)`;
          shelf.appendChild(btn);
          C.riseIn(btn, i * 180);
          return btn;
        });
        kitWrap.appendChild(shelf);

        const detail = document.createElement("div");
        detail.style.cssText = "width:420px; opacity:0; padding:8px 4px;";
        kitWrap.appendChild(detail);

        await C.sleep(1400);
        if (cancelled) return;
        director.clearCaption();

        const mainTile = tileEls[0];
        await C.clickLocal(director, mainTile, () => {
          mainTile.classList.add("is-inspected");
          detail.innerHTML = `
            <h2 style="margin:0 0 14px; font-size:24px;">${KIT_ITEM.name}</h2>
            <dl class="kit-facts" style="display:grid; gap:14px;">
              <div><dt>What it is</dt><dd>${KIT_ITEM.what}</dd></div>
              <div><dt>When it might help</dt><dd>${KIT_ITEM.when}</dd></div>
              <div><dt>What evidence suggests</dt><dd>${KIT_ITEM.evidence}</dd></div>
              <div><dt>When it may not help</dt><dd>${KIT_ITEM.caution}</dd></div>
            </dl>
            <button class="primary-action" id="ffh-add-kit" style="margin-top:18px;">Add to my kit</button>
          `;
          detail.style.transition = "opacity .6s ease";
          detail.style.opacity = "1";
        }, { travel: 900, holdAfter: 300 });
        if (cancelled) return;
        director.hideCursor();
        await C.sleep(2800); // hold — read the fact panel
        if (cancelled) return;

        const addBtn = detail.querySelector("#ffh-add-kit");
        await C.clickLocal(director, addBtn, () => {
          mainTile.classList.add("is-packed");
        }, { travel: 850, holdAfter: 200 });
        director.hideCursor();
        if (cancelled) return;

        // The item visually settles into the pouch (real .kit-case/.soft-kit
        // structure) — scaled up from its normal page-context size so it
        // reads as a large, singular product illustration, not a small
        // widget, per the "make it bigger, less cramped" note.
        C.fadeOut(kitWrap, 450);
        await C.sleep(600);
        if (cancelled) return;
        director.setCaption({ title: "Kept, privately, in your own kit." });
        layer.innerHTML = "";
        const pouchWrap = document.createElement("div");
        pouchWrap.style.cssText = "width:640px; height:520px; display:flex; align-items:center; justify-content:center;";
        pouchWrap.innerHTML = `
          <aside class="kit-case soft-kit is-filled" aria-hidden="true" style="transform:scale(1.55); transform-origin:center center;">
            <div class="kit-handle"></div>
            <div class="kit-open-frame">
              <div class="soft-kit-lid"><span class="kit-lid-pocket"><i></i><i></i><i></i></span><b>Luneura</b><small>take what helps</small></div>
              <div class="kit-zipper"><span></span></div>
              <div class="soft-kit-body">
                <header><div><p>My support kit</p><span>Drag supports into an open space</span></div><strong>1 / 13</strong></header>
                <div class="kit-pocket-grid">
                  <div class="kit-pocket is-packed">${C.icon(KIT_ITEM.id, { size: 18 })}<span>${KIT_ITEM.name}</span></div>
                  <div class="kit-pocket open-slot"><span>open space</span></div>
                </div>
              </div>
            </div>
          </aside>`;
        C.riseIn(pouchWrap.firstElementChild, 0);
        layer.appendChild(pouchWrap);
        await C.sleep(900);
        if (cancelled) return;
        director.clearCaption();
        await C.sleep(1900);
        if (cancelled) return;
        C.fadeOut(pouchWrap, 450);
        await C.sleep(700);
        if (cancelled) return;

        // ================= CALM RESET (brief, quiet) =================
        director.setCaption({ title: "Or just pause.", detail: "A guided breath, with a Stop here button always in reach." });
        layer.innerHTML = "";
        const resetWrap = document.createElement("div");
        resetWrap.style.cssText = "text-align:center;";
        resetWrap.innerHTML = `
          <p style="margin:0 0 74px; font-size:14px; letter-spacing:.14em; text-transform:uppercase; color:#9c4527; font-weight:700;">Calm reset</p>
          <div style="width:220px; height:220px; margin:0 auto; display:flex; align-items:center; justify-content:center; transform:scale(1.4); transform-origin:center center;"><div class="breathing-circle"><span>Ready</span></div></div>
        `;
        C.riseIn(resetWrap, 0);
        layer.appendChild(resetWrap);
        await C.sleep(1700);
        if (cancelled) return;
        director.clearCaption();
        const circle = resetWrap.querySelector(".breathing-circle");
        const label = circle.querySelector("span");
        const phases = [["Breathe in", "phase-in"], ["Hold", "phase-hold1"], ["Breathe out", "phase-out"]];
        for (const [text, cls] of phases) {
          if (cancelled) return;
          circle.className = "breathing-circle " + cls;
          label.textContent = text;
          await C.sleep(1500);
        }
        if (cancelled) return;
        C.fadeOut(resetWrap, 450);
        await C.sleep(650);
        if (cancelled) return;

        // ================= COMMUNICATE (brief) =================
        director.setCaption({ title: "Say it your way.", detail: "Words prepared in advance, for when they're hard to find live." });
        layer.innerHTML = "";
        const commWrap = document.createElement("div");
        commWrap.style.cssText = "display:flex; gap:48px;";
        COMM_CARDS.forEach(([front], i) => {
          const card = document.createElement("button");
          const tilt = i % 2 ? 2 : -2;
          card.dataset.tilt = String(tilt);
          card.style.cssText = `width:260px; height:170px; border-radius:18px; background:#fffaf1; box-shadow:0 22px 48px -28px rgba(51,42,34,.42); border:1px solid rgba(51,42,34,.08); padding:26px; text-align:left; font-family:var(--font-display); font-size:20px; line-height:1.35; color:var(--ink); cursor:pointer; transform:rotate(${tilt}deg); transform-style:preserve-3d;`;
          card.textContent = front;
          card.dataset.back = COMM_CARDS[i][1];
          commWrap.appendChild(card);
          C.riseIn(card, i * 220);
        });
        layer.appendChild(commWrap);
        await C.sleep(1700);
        if (cancelled) return;
        director.clearCaption();
        const firstCard = commWrap.children[0];
        await C.clickLocal(director, firstCard, () => {
          const tilt = firstCard.dataset.tilt;
          // Two explicit, equal-length halves timed to the transitionend
          // event rather than a guessed setTimeout, so the content swap
          // always lands exactly when the card is edge-on (invisible),
          // never mid-rotation.
          firstCard.style.transition = "transform .32s ease-in";
          firstCard.style.transform = `rotate(${tilt}deg) rotateY(90deg)`;
          firstCard.addEventListener("transitionend", function swap() {
            firstCard.removeEventListener("transitionend", swap);
            firstCard.textContent = firstCard.dataset.back;
            firstCard.style.fontSize = "16px";
            firstCard.style.transition = "transform .32s ease-out";
            firstCard.style.transform = `rotate(${tilt}deg) rotateY(0deg)`;
          }, { once: true });
        }, { travel: 800, holdAfter: 2100 });
        director.hideCursor();
        if (cancelled) return;
        C.fadeOut(commWrap, 450);
        await C.sleep(650);
        if (cancelled) return;

        // ================= SOUNDSCAPES (brief) =================
        director.setCaption({ title: "Or find your sound.", detail: "A small library of optional playlists for studying, transitions, or rest." });
        layer.innerHTML = "";
        const soundWrap = document.createElement("div");
        soundWrap.style.cssText = "display:flex; align-items:center; gap:60px;";
        soundWrap.innerHTML = `
          <div style="width:120px; height:120px; display:flex; align-items:center; justify-content:center;"><div class="record" style="transform:scale(1.3);"></div></div>
          <div style="display:flex; flex-direction:column; gap:16px;">
            ${["Study", "Transitions", "Rest"].map((label) => `<span style="padding:12px 26px; border-radius:999px; border:1px solid rgba(51,42,34,.18); font-size:16px; color:var(--ink); font-weight:650;">${label}</span>`).join("")}
          </div>
        `;
        C.riseIn(soundWrap, 0);
        layer.appendChild(soundWrap);
        await C.sleep(1300);
        director.clearCaption();
        const recordEl = soundWrap.querySelector(".record");
        recordEl.style.animation = "soundscape-spin 3.5s linear infinite";
        await C.sleep(2400);
        if (cancelled) return;
        C.fadeOut(soundWrap, 450);
        await C.sleep(500);
      })().catch((err) => { if (!cancelled) console.error("[demo] find-what-helps scene failed:", err); });

      return () => { cancelled = true; };
    },
  };
})();
