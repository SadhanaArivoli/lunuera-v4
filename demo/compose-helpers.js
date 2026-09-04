/**
 * Helpers for purpose-built demo compositions: scenes that build DOM
 * directly with V4's real CSS classes (styles.css is loaded straight into
 * demo.html, not via an iframe) and drive their own small local state,
 * rather than rendering inside the real app. Real classes/tokens/wording;
 * local, truthful interaction logic — not the real app's click handlers,
 * since there is no live app instance here to handle them.
 */
(function (global) {
  "use strict";

  function sleep(ms) { return new Promise((resolve) => setTimeout(resolve, ms)); }

  function moveCursorToElement(director, el) {
    const rect = el.getBoundingClientRect();
    const x = ((rect.left + rect.width / 2) / window.innerWidth) * 100;
    const y = ((rect.top + rect.height / 2) / window.innerHeight) * 100;
    director.moveCursor(x, y);
  }

  // Same deliberate sequencing as the real-fragment version: settle pause
  // -> cursor travels -> click -> hold. `onClick` runs the local state
  // update/re-render this composition needs (there is no real app.js click
  // handler to fall through to).
  async function clickLocal(director, el, onClick, { settle = 380, travel = 850, holdAfter = 700 } = {}) {
    el.scrollIntoView?.({ behavior: "instant", block: "center" });
    await sleep(settle);
    moveCursorToElement(director, el);
    await sleep(travel);
    director.clickCursor();
    onClick?.(el);
    await sleep(holdAfter);
  }

  function typewriteInto(el, text, { baseDelay = 26, jitter = 34, cursor = true } = {}) {
    return new Promise((resolve) => {
      let i = 0;
      el.textContent = "";
      const caret = cursor ? document.createElement("span") : null;
      if (caret) { caret.className = "demo-caret"; }
      (function step() {
        i += 1;
        el.textContent = text.slice(0, i);
        if (caret) el.appendChild(caret);
        if (i < text.length) setTimeout(step, baseDelay + Math.random() * jitter);
        else { caret?.remove(); resolve(); }
      })();
    });
  }

  // Simple fade+rise entrance for an element already in the DOM (as
  // opposed to .demo-rise's CSS-animation-delay version, for elements
  // created dynamically mid-scene rather than staggered at mount).
  function riseIn(el, delayMs = 0) {
    el.style.opacity = "0";
    el.style.transform = "translateY(14px)";
    el.style.transition = "opacity .7s cubic-bezier(.22,.61,.25,1), transform .8s cubic-bezier(.22,.61,.25,1)";
    setTimeout(() => { el.style.opacity = "1"; el.style.transform = "none"; }, delayMs + 20);
  }

  function fadeOut(el, ms = 500) {
    el.style.transition = `opacity ${ms}ms ease, transform ${ms + 100}ms ease`;
    el.style.opacity = "0";
    el.style.transform = "translateY(-10px)";
  }

  // Real product icon paths (copied from app.js's itemIcon()/journal sticker
  // set, not redrawn) — professional line icons instead of emoji, matching
  // what the actual product renders.
  const ICON_PATHS = {
    headphones: `<path d="M4 15v-3a8 8 0 0 1 16 0v3" fill="none" stroke="currentColor" stroke-width="1.6"/><rect x="2" y="14" width="5" height="7" rx="2" fill="currentColor" opacity=".85"/><rect x="17" y="14" width="5" height="7" rx="2" fill="currentColor" opacity=".85"/>`,
    earplugs: `<ellipse cx="9" cy="12" rx="3.4" ry="4.4" fill="currentColor" opacity=".85"/><ellipse cx="16" cy="12" rx="3.4" ry="4.4" fill="currentColor" opacity=".6"/>`,
    stim: `<circle cx="12" cy="12" r="7" fill="none" stroke="currentColor" stroke-width="1.6"/><circle cx="12" cy="12" r="2.4" fill="currentColor"/>`,
    weighted: `<rect x="4" y="9" width="16" height="10" rx="3" fill="currentColor" opacity=".8"/><path d="M8 9V7a4 4 0 0 1 8 0v2" fill="none" stroke="currentColor" stroke-width="1.6"/>`,
    moon: `<path d="M20 15.5A9 9 0 0 1 8.5 4 9 9 0 1 0 20 15.5Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>`,
  };
  function icon(name, { size = 22 } = {}) {
    return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" aria-hidden="true">${ICON_PATHS[name] || ICON_PATHS.stim}</svg>`;
  }

  global.Compose = { sleep, moveCursorToElement, clickLocal, typewriteInto, riseIn, fadeOut, icon };
})(window);
