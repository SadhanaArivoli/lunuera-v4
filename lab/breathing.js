// Breathing Orb station. Never autoplays; Start / Pause / Resume / Stop are real buttons; pace is
// adjustable; the animation can be turned off (still orb) or replaced by text only. When the site's
// "Reduce motion" setting (or the OS setting) is on, the orb never animates.
import { h, motionReduced } from "./lab-common.js";
import { PACE, clampPace, phaseAt, orbScale, paceLabel, cueText, SCALE } from "./breathing-model.js";

export function createBreathingStation(env) {
  let mode = motionReduced() ? "still" : "orb";          // "orb" | "still" | "text"
  let state = "idle", elapsed = 0, lastTs = 0, raf = 0, timer = 0, view = "2d", active = false, lastPhase = "";
  let pace = clampPace(env.prefs.get("pace", PACE.def));
  let view3d = null;

  const root = h("div", { class: "lab-panel-inner", hidden: true });
  env.panelHost.append(root);

  // ---- 2D / text surface ---------------------------------------------------------------------------
  const orb2d = h("div", { class: "lab-orb2d-disc", "aria-hidden": "true" });
  const cue2d = h("p", { class: "lab-orb-cue", "aria-hidden": "true" });
  const stage2d = h("div", { class: "lab-orb2d", hidden: true }, h("div", { class: "lab-orb2d-wrap" }, orb2d), cue2d);
  env.board2dHost.append(stage2d);
  // cue text shown over the 3D canvas too
  const cue3d = h("p", { class: "lab-orb-cue lab-orb-cue-3d", "aria-hidden": "true", hidden: true });
  env.stageOverlay.append(cue3d);

  // ---- controls ---------------------------------------------------------------------------------------
  const status = h("p", { class: "lab-small", role: "status" }, "Ready when you are. Nothing starts until you press Start.");
  const startBtn = h("button", { class: "lab-btn lab-primary", type: "button", onclick: () => start() }, "Start");
  const pauseBtn = h("button", { class: "lab-btn", type: "button", hidden: true, onclick: () => pause() }, "Pause");
  const resumeBtn = h("button", { class: "lab-btn", type: "button", hidden: true, onclick: () => resume() }, "Resume");
  const stopBtn = h("button", { class: "lab-btn", type: "button", hidden: true, onclick: () => stop() }, "Stop");
  const paceInput = h("input", { id: "orb-pace", type: "range", min: String(PACE.min), max: String(PACE.max), step: String(PACE.step), value: String(pace),
    oninput: e => setPace(e.target.value) });
  const paceOut = h("output", { for: "orb-pace" });
  const modeBtns = [["orb", "Animated orb"], ["still", "Still orb"], ["text", "Text only"]].map(([id, label]) =>
    h("button", { class: "lab-chip", type: "button", dataset: { mode: id }, onclick: () => setMode(id) }, label));
  const modeRow = h("div", { class: "lab-seg", role: "group", "aria-label": "How the guide is shown" }, modeBtns);
  const motionNote = h("p", { class: "lab-small lab-muted", hidden: true }, "Reduce motion is on, so the orb stays still and only the words change. You can change this in “Make this easier”.");

  function setPace(v, persist = true) {
    pace = clampPace(v);
    paceInput.value = String(pace);
    paceOut.textContent = paceLabel(pace);
    paceInput.setAttribute("aria-valuetext", paceLabel(pace));
    if (persist) env.prefs.set("pace", pace);        // only when the person actually moves the slider
  }
  function refreshModes() {
    const reduced = motionReduced();
    modeBtns.forEach(b => {
      b.setAttribute("aria-pressed", String(b.dataset.mode === mode));
      if (b.dataset.mode === "orb") { b.disabled = reduced; b.title = reduced ? "Reduce motion is on" : ""; }
    });
    motionNote.hidden = !reduced;
  }
  function setMode(m) {
    if (m === "orb" && motionReduced()) return;
    mode = m;
    refreshModes();
    // text-only uses the plain surface so no orb is drawn at all
    stage2d.classList.toggle("is-text", mode === "text");
    applyView();
    if (state === "running") { cancelLoop(); lastTs = 0; loop(); }
    paintStill();
    env.announce(m === "orb" ? "Animated orb" : m === "still" ? "Still orb, words only change" : "Text only");
  }

  // ---- run loop --------------------------------------------------------------------------------------------
  function cancelLoop() { cancelAnimationFrame(raf); clearTimeout(timer); raf = 0; timer = 0; }
  const animated = () => mode === "orb" && !motionReduced();
  const use3d = () => view === "3d" && mode !== "text" && !!view3d;
  function paint(ph) {
    const label = cueText(ph.phase);
    const s = animated() ? orbScale(ph.phase, ph.t) : 1;
    cue2d.textContent = label; cue3d.textContent = label; cue3d.hidden = !use3d();
    orb2d.style.transform = `scale(${s.toFixed(3)})`;
    view3d?.setScale(s);
    lastPhase = ph.phase;
  }
  function paintStill() {
    const label = state === "idle" ? "Press Start when you’re ready" : state === "paused" ? "Paused" : cueText(lastPhase || "in");
    cue2d.textContent = label; cue3d.textContent = label; cue3d.hidden = !use3d();
    if (state !== "running") { orb2d.style.transform = "scale(1)"; view3d?.setScale(1); }
  }
  function loop(ts = performance.now()) {
    if (state !== "running") return;
    const dt = lastTs ? Math.min(0.1, (ts - lastTs) / 1000) : 0;
    lastTs = ts; elapsed += dt;
    const ph = phaseAt(elapsed, pace);
    paint(ph);
    if (animated()) raf = requestAnimationFrame(loop);
    else timer = setTimeout(() => loop(performance.now()), Math.max(120, Math.min(ph.until * 1000, 1000)));
  }

  function setState(next, focusEl) {
    state = next;
    startBtn.hidden = next !== "idle";
    pauseBtn.hidden = next !== "running";
    resumeBtn.hidden = next !== "paused";
    stopBtn.hidden = next === "idle";
    status.textContent = next === "idle" ? "Ready when you are. Nothing starts until you press Start."
      : next === "running" ? "Guide running. Pause or stop whenever you like." : "Paused. Resume or stop whenever you like.";
    focusEl?.focus({ preventScroll: true });
  }
  function start() { elapsed = 0; lastTs = 0; lastPhase = ""; setState("running", pauseBtn); env.announce("Breathing guide started"); loop(); }
  function pause() { cancelLoop(); setState("paused", resumeBtn); paintStill(); env.announce("Paused"); }
  function resume() { lastTs = 0; setState("running", pauseBtn); env.announce("Resumed"); loop(); }
  function stop() { cancelLoop(); setState("idle", startBtn); lastPhase = ""; paintStill(); env.announce("Stopped"); }

  // ---- assemble ---------------------------------------------------------------------------------------------------
  root.append(
    h("h2", { class: "lab-h2", tabindex: "-1" }, "Breathing Orb"),
    h("p", { class: "lab-lede" }, "A soft orb that grows and shrinks. You can breathe with it, just watch it, or skip this station altogether."),
    h("p", { class: "lab-small" }, "Paced breathing isn’t comfortable or helpful for everyone. There’s no breath-holding and no “right” way here. If it doesn’t feel good, stop."),
    h("div", { class: "lab-row lab-wrap" }, startBtn, pauseBtn, resumeBtn, stopBtn),
    status,
    h("details", { class: "lab-sec", open: true }, h("summary", {}, "Pace and how it looks"),
      h("div", { class: "lab-field" }, h("label", { for: "orb-pace" }, "Pace"), paceInput, paceOut),
      h("p", { class: "lab-small lab-muted" }, "Between 3 and 8 seconds each way. Pick whatever is comfortable, or something slower or faster than you think you “should”."),
      modeRow, motionNote),
    env.strategy("lab-breathing-orb", "Breathing Orb"));
  setPace(pace, false);

  function applyView() {
    if (use3d()) { env.surface("3d"); stage2d.hidden = true; cue3d.hidden = false; }
    else { env.surface("2d"); stage2d.hidden = false; cue3d.hidden = true; }
  }

  async function ensure3D() {
    if (view3d) return true;
    const stage = env.getStage?.();
    if (!stage) return false;
    const lib = await env.loadLib();
    if (!lib) return false;
    const { createOrb3D } = await import("./breathing-3d.js");
    view3d = createOrb3D({ stage, lib });
    return true;
  }

  const api = {
    id: "orb", title: "Breathing Orb", panel: root,
    async setView(v) {
      view = v;
      if (v === "3d") {
        let ok = false;
        try { ok = await ensure3D(); } catch (err) { console.warn("3D orb unavailable", err); }
        if (!ok) { env.fallbackTo2d("The 3D orb couldn't start, so the simple view is shown. Everything works the same."); return; }
        if (view !== "3d" || !active) return;
        const stage = env.getStage();
        stage.canvas.setAttribute("role", "img");
        stage.canvas.setAttribute("aria-label", "A soft glowing orb on a wooden stand. The words beside it say when to breathe in or out.");
        view3d.activate();
      }
      applyView(); paintStill();
    },
    activate(v) {
      active = true; root.hidden = false;
      mode = motionReduced() && mode === "orb" ? "still" : mode;
      refreshModes();
      stage2d.classList.toggle("is-text", mode === "text");
      return api.setView(v);
    },
    deactivate() {
      active = false; root.hidden = true;
      if (state !== "idle") { cancelLoop(); state = "idle"; setState("idle"); }
      stage2d.hidden = true; cue3d.hidden = true;
      const stage = env.getStage?.();
      if (stage) { stage.canvas.removeAttribute("role"); stage.canvas.removeAttribute("aria-label"); }
    },
    dispose() { api.deactivate(); cancelLoop(); view3d?.dispose(); stage2d.remove(); cue3d.remove(); root.remove(); },
  };
  return api;
}
