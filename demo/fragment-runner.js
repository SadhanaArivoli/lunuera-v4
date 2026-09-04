/**
 * Shared helpers for "real-fragment" scenes — scenes that show one real V4
 * component floating on its own, isolated from the rest of the page, rather
 * than a zoomed/cropped view of a whole page. Technique: the real app
 * renders normally inside a fixed-size iframe (so its desktop CSS layout is
 * exactly what a person would see), and a small injected stylesheet hides
 * everything except the target element and re-centers *that element itself*
 * (position: fixed, centered) — so it "floats" at its own natural size, not
 * a scaled crop of a giant page. The whole iframe is then uniformly
 * downscaled once (a single fit computed at fragment-creation time, not
 * recomputed per shot) to sit nicely in the demo composition. Nothing here
 * reconstructs any V4 UI — every pixel is the real, unmodified app; only
 * visibility and position are touched, and only inside the isolated
 * cinematic iframe.
 */
(function (global) {
  "use strict";

  function sleep(ms) { return new Promise((resolve) => setTimeout(resolve, ms)); }

  // Renders at a fixed real desktop size (so V4's own responsive CSS
  // reflows exactly as it would for a real visitor), then scales the whole
  // thing down once to fit the stage. No per-shot math after this — every
  // shot is just a CSS visibility/position swap inside the iframe's own
  // document, which is what makes this robust against the crop-math bugs
  // the previous zoom-based approach had.
  function createFragment(container, { stageWidth = 820, stageHeight = 600, iframeWidth = 1280, iframeHeight = 880 } = {}) {
    const stageEl = document.createElement("div");
    stageEl.className = "fragment-stage";
    stageEl.style.width = `${stageWidth}px`;
    stageEl.style.height = `${stageHeight}px`;

    const cam = document.createElement("div");
    cam.className = "fragment-camera";
    cam.style.width = `${iframeWidth}px`;
    cam.style.height = `${iframeHeight}px`;
    const scale = Math.min(stageWidth / iframeWidth, stageHeight / iframeHeight);
    cam.style.transform = `scale(${scale})`;
    cam.style.transformOrigin = "top left";
    cam.style.position = "absolute";
    cam.style.left = `${(stageWidth - iframeWidth * scale) / 2}px`;
    cam.style.top = `${(stageHeight - iframeHeight * scale) / 2}px`;

    const iframe = document.createElement("iframe");
    iframe.width = String(iframeWidth);
    iframe.height = String(iframeHeight);
    iframe.src = "../index.html?cinematic=1&fragment=1";
    iframe.title = "Luneura V4";
    cam.appendChild(iframe);
    stageEl.appendChild(cam);
    container.appendChild(stageEl);
    return { stageEl, cam, iframe };
  }

  function whenReady(iframe) {
    return new Promise((resolve) => iframe.addEventListener("load", () => resolve(), { once: true }));
  }

  function resolveTarget(doc, target) {
    if (!target) return null;
    if (target.startsWith("css:")) return doc.querySelector(target.slice(4));
    if (target.startsWith("aria:")) return doc.querySelector(`[aria-label="${CSS.escape(target.slice(5))}"]`);
    if (target.startsWith("exact:")) {
      const text = target.slice(6).trim().toLowerCase();
      return Array.from(doc.querySelectorAll("button, a, summary, [role='button']"))
        .find((el) => el.innerText.trim().toLowerCase() === text) ?? null;
    }
    if (target.startsWith("text:")) {
      const text = target.slice(5).toLowerCase();
      return Array.from(doc.querySelectorAll("button, a, summary, label, [role='button'], tr, td"))
        .find((el) => el.innerText.trim().toLowerCase().includes(text)) ?? null;
    }
    return doc.querySelector(target);
  }

  function waitForTarget(doc, target, { timeout = 4000, interval = 60 } = {}) {
    return new Promise((resolve, reject) => {
      const start = performance.now();
      (function poll() {
        const el = resolveTarget(doc, target);
        if (el) return resolve(el);
        if (performance.now() - start > timeout) return reject(new Error(`fragment target not found: ${target}`));
        setTimeout(poll, interval);
      })();
    });
  }

  // Hides everything in the document except `selector` (and its
  // descendants), then re-centers that element via fixed positioning so it
  // "floats" regardless of where it originally sat in the page. Only ever
  // one isolation active at a time — calling this again swaps it, no need
  // for callers to track/remove the previous one.
  function isolateShot(doc, selector, { maxWidth = "820px", background = "#fff" } = {}) {
    doc.querySelector("style[data-cinematic-isolate]")?.remove();
    const styleEl = doc.createElement("style");
    styleEl.setAttribute("data-cinematic-isolate", "1");
    styleEl.textContent = `
      html, body { background: ${background} !important; }
      body > * { visibility: hidden !important; }
      ${selector}, ${selector} * { visibility: visible !important; }
      ${selector} {
        display: block !important;
        position: fixed !important;
        top: 50% !important; left: 50% !important;
        transform: translate(-50%, -50%) !important;
        margin: 0 !important;
        max-width: ${maxWidth} !important;
        max-height: 90vh !important;
        overflow: auto !important;
        z-index: 999999 !important;
      }
    `;
    doc.head.appendChild(styleEl);
    return () => styleEl.remove();
  }

  // Fade out, swap which element is isolated (+ optional real clicks to
  // reach the next state), fade back in. This is how shots change within a
  // scene — the isolation swap happens entirely while invisible, so it's
  // never seen as a jump.
  async function cutTo(stageEl, doc, selector, opts) {
    stageEl.style.transition = "opacity .4s ease";
    stageEl.style.opacity = "0";
    await sleep(430);
    await waitForTarget(doc, selector);
    isolateShot(doc, selector, opts);
    await sleep(80);
    stageEl.style.opacity = "1";
    await sleep(520);
  }

  function moveCursorToFragmentTarget(director, iframe, target) {
    const frameRect = iframe.getBoundingClientRect();
    const rect = target.getBoundingClientRect();
    const x = ((frameRect.left + rect.left + rect.width / 2) / window.innerWidth) * 100;
    const y = ((frameRect.top + rect.top + rect.height / 2) / window.innerHeight) * 100;
    director.moveCursor(x, y);
  }

  async function hoverReal(director, iframe, doc, target, { hold = 900 } = {}) {
    const el = await waitForTarget(doc, target);
    moveCursorToFragmentTarget(director, iframe, el);
    await sleep(hold);
    return el;
  }

  // Deliberately slow and sequenced: settle pause -> cursor travels ->
  // click -> hold for the UI to react. Each step a discrete beat, never
  // overlapping with a camera/isolation change (those only ever happen
  // inside cutTo's hidden window).
  async function clickReal(director, iframe, doc, target, { settle = 380, travel = 900, holdAfter = 700 } = {}) {
    const el = await waitForTarget(doc, target);
    el.scrollIntoView({ behavior: "instant", block: "center" });
    await sleep(settle);
    moveCursorToFragmentTarget(director, iframe, el);
    await sleep(travel);
    el.focus?.({ preventScroll: true });
    director.clickCursor();
    el.click();
    await sleep(holdAfter);
    return el;
  }

  function typeReal(win, target, value, { baseDelay = 26, jitter = 36 } = {}) {
    return new Promise((resolve) => {
      const proto = target.tagName === "TEXTAREA" ? win.HTMLTextAreaElement.prototype : win.HTMLInputElement.prototype;
      const setter = Object.getOwnPropertyDescriptor(proto, "value")?.set;
      let i = 0;
      setter?.call(target, "");
      target.dispatchEvent(new win.Event("input", { bubbles: true }));
      (function step() {
        i += 1;
        setter?.call(target, value.slice(0, i));
        target.dispatchEvent(new win.Event("input", { bubbles: true }));
        if (i < value.length) setTimeout(step, baseDelay + Math.random() * jitter);
        else resolve();
      })();
    });
  }

  async function prepareThenReveal(stageEl, run) {
    stageEl.style.opacity = "0";
    await run();
    void stageEl.offsetHeight;
    stageEl.style.transition = "opacity .5s ease";
    stageEl.style.opacity = "1";
  }

  // Injects extra, scoped hide rules on top of whatever isolateShot() last
  // set — used for shot-internal decluttering (e.g. hiding the other
  // decoration fieldsets while the sticker picker has the frame).
  // Presentation-only: the element still exists, nothing about content or
  // behavior changes, and it's removed again when the shot moves on.
  function injectStyle(doc, css) {
    const styleEl = doc.createElement("style");
    styleEl.textContent = css;
    doc.head.appendChild(styleEl);
    return () => styleEl.remove();
  }

  global.FragmentRunner = {
    createFragment, whenReady, resolveTarget, waitForTarget,
    isolateShot, cutTo, moveCursorToFragmentTarget,
    hoverReal, clickReal, typeReal, sleep, prepareThenReveal, injectStyle,
  };
})(window);
