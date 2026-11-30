// Small shared helpers for the Coping Skills Lab: DOM builder (text always goes in as text, never
// markup), storage keys, motion preference, and a polite announcer for screen readers.

export const KEYS = {
  gardens: "luneura-v4-lab-gardens",   // explicit "save this arrangement" only
  box: "luneura-v4-lab-box",           // cards the person chose to keep on this device (explicit)
  prefs: "luneura-v4-lab-prefs",       // non-personal: preferred view + breathing pace
};

export function readStore(key, fallback) {
  try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; } catch { return fallback; }
}
export function writeStore(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch { return false; }
}
export function removeStore(key) { try { localStorage.removeItem(key); } catch {} }

export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const uid = () => Math.random().toString(36).slice(2, 9);

/** True when the site's "Reduce motion" setting or the operating system asks for less motion. */
export function motionReduced() {
  try {
    return document.documentElement.classList.contains("reduce-motion") || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  } catch { return false; }
}

/** Build a DOM node. `text` and string children are inserted as text, so user labels can never become markup. */
export function h(tag, props, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k === "class") el.className = v;
    else if (k === "text") el.textContent = v;
    else if (k === "dataset") Object.assign(el.dataset, v);
    else if (k.startsWith("on") && typeof v === "function") el.addEventListener(k.slice(2).toLowerCase(), v);
    else el.setAttribute(k, v === true ? "" : String(v));
  }
  for (const kid of kids.flat(Infinity)) {
    if (kid == null || kid === false) continue;
    el.append(kid.nodeType ? kid : document.createTextNode(String(kid)));
  }
  return el;
}

export function svg(markup, cls) {
  const t = document.createElement("template");
  t.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" ${cls ? `class="${cls}"` : ""} viewBox="-50 -50 100 100" aria-hidden="true" focusable="false">${markup}</svg>`;
  return t.content.firstElementChild;
}

export function makeAnnouncer(el) {
  let timer = 0;
  return msg => {
    clearTimeout(timer);
    el.textContent = "";
    timer = setTimeout(() => { el.textContent = msg; }, 30);   // re-set so repeated identical messages are read again
  };
}

/** Roving-tabindex arrow-key navigation inside a container of buttons. */
export function rovingList(container, selector, { onMove } = {}) {
  container.addEventListener("keydown", e => {
    if (!["ArrowDown", "ArrowUp", "Home", "End", "ArrowLeft", "ArrowRight"].includes(e.key)) return;
    const items = [...container.querySelectorAll(selector)];
    const i = items.indexOf(document.activeElement);
    if (i < 0) return;
    e.preventDefault();
    let n = i;
    if (e.key === "ArrowDown" || e.key === "ArrowRight") n = Math.min(items.length - 1, i + 1);
    if (e.key === "ArrowUp" || e.key === "ArrowLeft") n = Math.max(0, i - 1);
    if (e.key === "Home") n = 0;
    if (e.key === "End") n = items.length - 1;
    items[n].focus();
    onMove?.(items[n]);
  });
}

export function webglAvailable() {
  try {
    const cv = document.createElement("canvas");
    const gl = cv.getContext("webgl2") || cv.getContext("webgl");
    if (!gl) return false;
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    return true;
  } catch { return false; }
}
