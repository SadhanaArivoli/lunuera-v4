// Luneura Coping Skills Lab: the shell. Builds the tab row, view toggle, stage and panel, owns the one
// shared WebGL stage, and opens/closes stations with full cleanup. The studio is optional: every
// station is reachable from the tab row, and every station works in the simple (non-WebGL) view.
import { h, readStore, writeStore, KEYS, makeAnnouncer, webglAvailable } from "./lab-common.js";
import { createStrategyPanel } from "./strategy.js";
import { STATIONS } from "./stations.js";

const FACTORIES = {
  garden: () => import("./garden.js").then(m => m.createGardenStation),
  orb: () => import("./breathing.js").then(m => m.createBreathingStation),
  table: () => import("./table.js").then(m => m.createTableStation),
  box: () => import("./box.js").then(m => m.createBoxStation),
};

/**
 * mount(host, { modelUrl, strategyApi, initial })
 *  strategyApi: { getStatus(id), addToKit(id), removeFromKit(id), setOutcome(id, outcome), keep(id) }
 * Returns a dispose() function.
 */
export function mount(host, options) {
  const { modelUrl, strategyApi, initial = "room" } = options;
  const prefs = Object.assign({ view: "3d" }, readStore(KEYS.prefs, {}));
  const canGL = webglAvailable();
  let forced2d = !canGL;
  let view = !canGL || prefs.view === "2d" ? "2d" : "3d";
  let stage = null, lib = null, libPromise = null, room3d = null, current = null, disposed = false;
  const stations = new Map();

  // ---- DOM ------------------------------------------------------------------------------------------
  const live = h("div", { class: "lab-live", role: "status", "aria-live": "polite" });
  const announce = makeAnnouncer(live);
  const notice = h("p", { class: "lab-notice", role: "status", hidden: true });
  const tabs = h("nav", { class: "lab-tabs", "aria-label": "Lab stations" },
    [{ id: "room", name: "Studio" }, ...STATIONS].map(s => h("button", { class: "lab-tab", type: "button", dataset: { tab: s.id }, "aria-label": s.name === "Studio" ? "Studio, the overview" : s.name, onclick: () => show(s.id, true) },
      h("span", { class: "lab-tab-long", "aria-hidden": "true" }, s.tab || s.name), h("span", { class: "lab-tab-short", "aria-hidden": "true" }, s.short || s.name))));
  const btn3d = h("button", { class: "lab-chip", type: "button", dataset: { view: "3d" }, onclick: () => setView("3d") }, "3D view");
  const btn2d = h("button", { class: "lab-chip", type: "button", dataset: { view: "2d" }, onclick: () => setView("2d") }, "Simple view");
  const viewToggle = h("div", { class: "lab-viewtoggle", role: "group", "aria-label": "How to see the lab" }, btn3d, btn2d);
  const overlay = h("div", { class: "lab-overlay", hidden: true });
  const stageOverlay = h("div", { class: "lab-stage-overlay" });
  const slot3d = h("div", { class: "lab-3d-slot" }, overlay);
  const board2dHost = h("div", { class: "lab-board-slot" });
  const roomCards = h("div", { class: "lab-room-cards", hidden: true },
    h("p", { class: "lab-lede" }, "Choose a station. Each one is a small, optional activity with no goal and no time limit."),
    h("ul", { class: "lab-cardgrid" }, STATIONS.map(s => h("li", {},
      h("button", { class: "lab-stationcard", type: "button", onclick: () => show(s.id, true) },
        h("span", { class: "lab-stationcard-glyph", "aria-hidden": "true" }, s.glyph),
        h("b", {}, s.name), h("small", {}, s.blurb), h("span", { class: "lab-stationcard-go" }, "Open →"))))));
  const slot2d = h("div", { class: "lab-2d-slot" }, roomCards, board2dHost);
  const stageEl = h("div", { class: "lab-stage", dataset: { surface: "2d" } }, slot3d, slot2d, stageOverlay);
  const panel = h("aside", { class: "lab-panel", "aria-label": "Activity controls" });
  const back = h("button", { class: "lab-btn lab-back", type: "button", onclick: () => show("room", true) }, "← Back to the studio");
  const root = h("div", { class: "lab", dataset: { mode: "room" } },
    h("div", { class: "lab-top" }, tabs, viewToggle),
    notice,
    h("div", { class: "lab-body" }, stageEl, h("div", { class: "lab-side" }, back, panel)),
    live);
  host.replaceChildren(root);

  // ---- shared environment handed to every station -------------------------------------------------------
  const env = {
    panelHost: panel, board2dHost, stageOverlay,
    getStage: () => stage,
    loadLib: () => libPromise,
    announce,
    surface(which) { stageEl.dataset.surface = which; },
    fallbackTo2d(msg) { forced2d = true; view = "2d"; refreshToggle(); showNotice(msg); stations.get(current)?.setView?.("2d"); if (current === "room") showRoom(); },
    strategy: (itemId, name) => createStrategyPanel({ itemId, name, api: strategyApi, announce }),
    prefs: { get: (k, d) => (readStore(KEYS.prefs, {}))[k] ?? d, set: (k, v) => writeStore(KEYS.prefs, { ...readStore(KEYS.prefs, {}), [k]: v }) },
  };

  function showNotice(msg) { notice.textContent = msg; notice.hidden = !msg; announce(msg); }
  function refreshToggle() {
    btn3d.setAttribute("aria-pressed", String(view === "3d"));
    btn2d.setAttribute("aria-pressed", String(view === "2d"));
    btn3d.disabled = forced2d;
    btn3d.title = forced2d ? "3D isn't available on this device or browser, so the simple view is used." : "";
    root.dataset.view = view;
  }
  function refreshTabs() {
    tabs.querySelectorAll(".lab-tab").forEach(b => { const on = b.dataset.tab === current; b.setAttribute("aria-current", on ? "page" : "false"); b.classList.toggle("is-current", on); });
  }

  // ---- 3D resources (loaded only when the 3D view is wanted) ---------------------------------------------------
  async function ensure3D() {
    if (stage && lib) return true;
    try {
      const kit = await import("./three-kit.js");
      if (disposed) return false;
      stage = kit.createStage(slot3d, { onContextLost: () => env.fallbackTo2d("The 3D view stopped (the browser reclaimed the graphics). The simple view is shown instead; nothing was lost.") });
      libPromise = kit.loadLibrary(modelUrl).catch(err => { console.warn("Lab models failed to load", err); return null; });
      lib = await libPromise;
      if (!lib) { stage.dispose(); stage = null; return false; }
      return true;
    } catch (err) {
      console.warn("3D unavailable", err);
      stage?.dispose?.(); stage = null; lib = null; libPromise = null;
      return false;
    }
  }

  async function getStation(id) {
    if (stations.has(id)) return stations.get(id);
    const factory = await FACTORIES[id]();
    const st = factory(env);
    stations.set(id, st);
    return st;
  }

  async function showRoom() {
    current = "room";
    refreshTabs(); root.dataset.mode = "room";
    for (const st of stations.values()) st.deactivate();
    if (view === "3d" && !forced2d) {
      if (!(await ensure3D()) || current !== "room") { if (current === "room") { forced2d = true; view = "2d"; refreshToggle(); showNotice("The 3D studio couldn't start, so the simple view is shown. Every activity still works."); return showRoom(); } return; }
      if (!room3d) {
        const { createRoom3D } = await import("./room.js");
        room3d = createRoom3D({ stage, lib, overlay, onOpen: id => show(id, true), reduced: () => document.documentElement.classList.contains("reduce-motion") });
      }
      if (current !== "room") return;
      roomCards.hidden = true; overlay.hidden = false;
      env.surface("3d"); room3d.activate();
      stage.canvas.removeAttribute("role"); stage.canvas.removeAttribute("aria-label");
      stage.canvas.setAttribute("aria-hidden", "true");
    } else {
      overlay.hidden = true; env.surface("2d"); roomCards.hidden = false;
      board2dHost.hidden = true;
    }
    panel.hidden = true;
  }

  async function showStation(id) {
    current = id;
    refreshTabs(); root.dataset.mode = "station";
    overlay.hidden = true; roomCards.hidden = true; board2dHost.hidden = false; panel.hidden = false;
    stage?.canvas.removeAttribute("aria-hidden");
    for (const [sid, st] of stations) if (sid !== id) st.deactivate();
    if (view === "3d" && !forced2d) {
      const ok = await ensure3D();
      if (!ok) { forced2d = true; view = "2d"; refreshToggle(); showNotice("The 3D view couldn't start, so the simple view is shown. Everything works the same."); }
      if (current !== id) return;
    }
    const st = await getStation(id);
    if (current !== id || disposed) return;
    await st.activate(view);
  }

  async function show(id, moveFocus = false) {
    try {
      if (id === "room") await showRoom(); else await showStation(id);
    } catch (err) {
      console.warn("Lab station failed", err);
      showNotice("Something went wrong opening that. You can go back to the studio and try again.");
      return;
    }
    if (id === "room") { announce("Studio"); if (moveFocus) tabs.querySelector('[data-tab="room"]').focus({ preventScroll: true }); }
    else { announce(`${STATIONS.find(s => s.id === id).name} opened`); if (moveFocus) stations.get(id)?.panel.querySelector("h2")?.focus({ preventScroll: true }); }
    host.dispatchEvent(new CustomEvent("lab:shown", { detail: id }));
  }

  async function setView(v) {
    if (v === "3d" && forced2d) { showNotice(canGL ? "3D isn't available right now, so the simple view stays on." : "3D isn't supported on this device or browser, so the simple view is used."); return; }
    view = v; prefs.view = v; writeStore(KEYS.prefs, { ...readStore(KEYS.prefs, {}), view: v });
    refreshToggle();
    showNotice("");
    await show(current || "room");
    announce(v === "3d" ? "3D view" : "Simple view");
  }

  refreshToggle(); refreshTabs();
  if (!canGL) showNotice("3D isn't supported on this device or browser, so the simple view is used. Every activity works the same way.");
  show(STATIONS.some(s => s.id === initial) ? initial : "room");

  return function dispose() {
    disposed = true;
    for (const st of stations.values()) { try { st.dispose(); } catch (e) { console.warn(e); } }
    stations.clear();
    try { room3d?.dispose(); } catch {}
    if (lib) { try { lib.dispose(); } catch {} }
    try { stage?.dispose(); } catch {}
    stage = null; lib = null; room3d = null;
    host.replaceChildren();
  };
}
