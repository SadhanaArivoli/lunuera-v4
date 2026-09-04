/**
 * Opening — pure composition. Mark, pause, title, pause, hero line, then a
 * few physical pieces (journal paper corner, a kit tile, a scrapbook page
 * corner) drift quietly into the edges of frame — establishing Luneura's
 * physical-object visual language before any feature is named.
 */
(function () {
  "use strict";
  window.DemoScenes = window.DemoScenes || {};

  window.DemoScenes.opening = {
    mount(container, director) {
      director.hideCursor();
      director.clearCaption();

      const inner = document.createElement("div");
      inner.className = "demo-scene-inner";
      inner.style.textAlign = "center";
      inner.style.position = "relative";
      inner.innerHTML = `
        <div class="demo-rise" style="
          animation-delay: .45s; width: 84px; height: 84px; margin: 0 auto 30px; border-radius: 50%;
          background: linear-gradient(135deg, #efd79b 0 34%, #dc9282 34% 67%, #86b9ae 67%);
          box-shadow: 0 18px 44px -18px rgba(51, 42, 34, .45);
        "></div>
        <h1 class="demo-rise" style="
          animation-delay: 1.15s; margin: 0 0 22px; font-family: Georgia, 'Iowan Old Style', serif;
          font-weight: 400; font-size: clamp(40px, 6vw, 68px); color: #211e18; letter-spacing: -0.01em;
        ">Luneura</h1>
        <p class="demo-rise" style="
          animation-delay: 1.95s; margin: 0 auto; max-width: 520px; font-size: clamp(17px, 1.6vw, 21px);
          line-height: 1.5; color: #5b5546;
        ">Understand yourself. Find what helps.</p>
      `;
      container.appendChild(inner);

      // Three small physical pieces drift in around the edges, late in the
      // hold — brief, quiet, establishing the paper/card/scrapbook language
      // without naming any feature yet.
      const pieces = document.createElement("div");
      pieces.style.cssText = "position:absolute; inset:0; pointer-events:none;";
      pieces.innerHTML = `
        <div class="op-piece" style="left:9%; top:20%; width:86px; height:108px; background:#fffaf0; border-radius:3px; box-shadow:5px 6px 0 rgba(51,42,34,.08); transform:rotate(-7deg);"></div>
        <div class="op-piece" style="right:11%; top:24%; width:100px; height:64px; background:#eef1e7; border-radius:12px; box-shadow:0 14px 30px -18px rgba(36,76,69,.4); transform:rotate(5deg);"></div>
        <div class="op-piece" style="right:15%; bottom:16%; width:78px; height:96px; background:#f4ecdd; border-radius:2px; box-shadow:4px 5px 0 rgba(48,75,82,.08); transform:rotate(9deg);"></div>
      `;
      inner.appendChild(pieces);
      const styleEl = document.createElement("style");
      styleEl.textContent = `.op-piece{position:absolute; opacity:0; transition:opacity 1.4s ease, transform 1.6s cubic-bezier(.22,1,.36,1);} .op-piece.is-in{opacity:.9;}`;
      document.head.appendChild(styleEl);
      const pieceTimer = setTimeout(() => {
        pieces.querySelectorAll(".op-piece").forEach((el, i) => {
          setTimeout(() => el.classList.add("is-in"), i * 220);
        });
      }, 3600);

      return () => { clearTimeout(pieceTimer); styleEl.remove(); };
    },
  };
})();
