// Sensory Table station: controller and panel. Six objects you can choose, move, turn, tip, recolour
// and rearrange into a tray. Movement is optional per object, off by default, and never runs when
// "Reduce motion" is on. The simple view offers every control the 3D view does.
import { h, motionReduced, rovingList } from "./lab-common.js";
import { TableModel, KINDS, KIND_ORDER, COLORS, SLOT_POS, ANIM_WORDS, TURN_STEP, TILT_STEP, colorName, colorHex, animOffsets, normDeg } from "./table-model.js";
import { TABLE_GLYPHS, glyphSvg } from "./glyphs.js";
import { createTable2D } from "./table-2d.js";

const KEY_HELP = "Keyboard: in Move mode the arrow keys move the chosen object; in Turn mode left and right turn it and up and down tip it. T switches between Move and Turn, N and P choose the next or previous object, Space gives a spinner a gentle spin, Escape lets go.";

export function createTableStation(env) {
  const model = new TableModel();
  let board2d = null, view3d = null, view = "2d", active = false, mode = "move", raf = 0, lastTs = 0, clock = 0, offsets = new Map(), moveTimer = 0;
  const inertia = new Map();

  const root = h("div", { class: "lab-panel-inner", hidden: true });
  env.panelHost.append(root);
  const say = m => env.announce(m);
  const getMode = () => mode;
  const canFlick = () => !motionReduced();
  const syncViews = offs => { if (offs) offsets = offs; board2d?.sync(offsets); view3d?.sync(offsets); };
  const sayLater = id => { clearTimeout(moveTimer); moveTimer = setTimeout(() => { const it = model.get(id); if (it) say(`${model.label(it)} is now ${model.where(it)}`); }, 450); };

  // ---- animation clock (only while something has been set to move) -------------------------------------
  const needsLoop = () => !motionReduced() && (model.anyAnimating() || inertia.size > 0);
  function frame(ts) {
    raf = 0;
    const dt = lastTs ? Math.min(0.05, (ts - lastTs) / 1000) : 0;
    lastTs = ts; clock += dt;
    for (const [id, vel] of inertia) {
      const it = model.get(id);
      if (!it) { inertia.delete(id); continue; }
      it.rot = normDeg(it.rot + vel * dt);
      const nv = vel * Math.pow(0.5, dt / 0.9);
      if (Math.abs(nv) < 6) inertia.delete(id); else inertia.set(id, nv);
    }
    const offs = new Map();
    for (const it of model.items) if (it.animate) offs.set(it.id, animOffsets(it.kind, clock + it.id * 1.3));
    syncViews(offs);
    if (needsLoop()) raf = requestAnimationFrame(frame);
    else { lastTs = 0; renderList(); renderSelected(); }
  }
  function kick() { if (!raf && needsLoop()) { lastTs = 0; raf = requestAnimationFrame(frame); } else if (!needsLoop()) syncViews(new Map()); }

  // ---- object list --------------------------------------------------------------------------------------------
  const list = h("ul", { class: "lab-list", "aria-label": "Objects on the table" });
  rovingList(list, ".lab-listitem");
  const icon = it => { const w = document.createElement("span"); w.className = "lab-piece-icon small"; w.innerHTML = glyphSvg(TABLE_GLYPHS[KINDS[it.kind].glyph](colorHex(it.color)), 30); return w; };
  function renderList() {
    const focusedId = list.contains(document.activeElement) ? document.activeElement.dataset.id : null;
    list.replaceChildren(...model.items.map((it, i) => {
      const sel = it.id === model.selectedId, tab = sel || (model.selectedId == null && i === 0);
      return h("li", {}, h("button", { class: "lab-listitem", type: "button", "aria-pressed": String(sel), tabindex: tab ? "0" : "-1", dataset: { id: it.id }, onclick: () => model.select(it.id) },
        icon(it), h("span", { class: "lab-li-text" }, h("b", {}, model.label(it)), h("small", {}, `${colorName(it.color)} · ${model.where(it)}${it.animate ? " · moving gently" : ""}`))));
    }));
    if (focusedId) list.querySelector(`[data-id="${focusedId}"]`)?.focus({ preventScroll: true });
  }

  // ---- mode ---------------------------------------------------------------------------------------------------------
  const modeBtns = [["move", "Move"], ["turn", "Turn"]].map(([id, label]) => h("button", { class: "lab-chip", type: "button", dataset: { mode: id }, onclick: () => setMode(id) }, label));
  function setMode(m) {
    mode = m;
    modeBtns.forEach(b => b.setAttribute("aria-pressed", String(b.dataset.mode === m)));
    modeNote.textContent = m === "move" ? "Drag an object to move it. Tap an empty spot to move the chosen object there." : "Drag across an object to turn it. Up and down tips it.";
    const cv = env.getStage?.()?.canvas; if (cv) cv.dataset.mode = m;
    board2d && (board2d.el.dataset.mode = m);
    say(m === "move" ? "Move mode" : "Turn mode");
  }
  const modeNote = h("p", { class: "lab-small lab-muted" });
  const modeRow = h("div", { class: "lab-seg", role: "group", "aria-label": "What dragging does" }, modeBtns);

  // ---- selected object controls --------------------------------------------------------------------------------------------
  const selTitle = h("h3", { class: "lab-h3", id: "table-sel-h" });
  const selInfo = h("p", { class: "lab-small" });
  const step = () => 0.12;
  const pb = (label, dx, dz, g) => h("button", { class: "lab-btn lab-pad", type: "button", "aria-label": label, onclick: () => { const s = model.selected; if (s && model.nudge(s.id, dx * step(), dz * step())) sayLater(s.id); else say("That is the edge of the table."); } }, g);
  const pad = h("div", { class: "lab-dpad", role: "group", "aria-label": "Move the chosen object" },
    h("span"), pb("Move toward the back", 0, -1, "↑"), h("span"), pb("Move left", -1, 0, "←"), h("span", { class: "lab-dpad-dot", "aria-hidden": "true" }), pb("Move right", 1, 0, "→"), h("span"), pb("Move toward the front", 0, 1, "↓"), h("span"));
  const turnL = h("button", { class: "lab-btn", type: "button", onclick: () => turnSel(-TURN_STEP) }, "↺ Turn left");
  const turnR = h("button", { class: "lab-btn", type: "button", onclick: () => turnSel(TURN_STEP) }, "Turn right ↻");
  const tipF = h("button", { class: "lab-btn", type: "button", onclick: () => tipSel(-TILT_STEP) }, "Tip back");
  const tipB = h("button", { class: "lab-btn", type: "button", onclick: () => tipSel(TILT_STEP) }, "Tip forward");
  const tipRow = h("div", { class: "lab-row view3d-only-row", role: "group", "aria-label": "Tip the chosen object (3D view)" }, tipF, tipB);
  function turnSel(d) { const s = model.selected; if (s) { model.turn(s.id, d); say(`${model.label(s)} turned to ${s.rot} degrees`); } }
  function tipSel(d) { const s = model.selected; if (s) { model.tipBy(s.id, d); say(`${model.label(s)} tipped to ${s.tilt} degrees`); } }
  const swatches = h("div", { class: "lab-swatches", role: "group", "aria-label": "Colour" }, COLORS.map(([id, name, hex]) =>
    h("button", { class: "lab-swatch", type: "button", "aria-label": name, title: name, dataset: { color: id }, style: `--sw:${hex}`, onclick: () => { const s = model.selected; if (s && model.setColor(s.id, id)) say(`Colour: ${name}`); } })));
  const placeSel = h("select", { id: "table-place", onchange: e => {
    const s = model.selected; if (!s) return;
    const v = e.target.value, slot = v === "table" ? null : Number(v);
    if (model.place(s.id, slot)) say(`${model.label(s)} ${model.where(s)}`); else say("That cup is already taken.");
    renderSelected();
  } });
  const placeRow = h("label", { class: "lab-field", for: "table-place" }, "Place it", placeSel);
  const animChk = h("input", { type: "checkbox", id: "table-anim", onchange: e => { const s = model.selected; if (s) { model.setAnimate(s.id, e.target.checked); kick(); say(e.target.checked ? `${model.label(s)} will ${ANIM_WORDS[KINDS[s.kind].anim]}` : `${model.label(s)} is still`); } } });
  const animLabel = h("label", { class: "lab-check", for: "table-anim" }, animChk, h("span", { id: "table-anim-text" }));
  const spinBtn = h("button", { class: "lab-btn", type: "button", onclick: () => { const s = model.selected; if (s && !motionReduced()) { inertia.set(s.id, 420); kick(); say(`${model.label(s)} is spinning. It will slow down on its own.`); } } }, "Give it a spin");
  const motionNote = h("p", { class: "lab-small lab-muted", hidden: true }, "Reduce motion is on, so objects stay still. Turning and tipping with the buttons still works.");
  const doneBtn = h("button", { class: "lab-btn", type: "button", onclick: () => { model.select(null); say("No object chosen"); } }, "Done with this object");
  const selected = h("section", { class: "lab-sel-box", "aria-labelledby": "table-sel-h" },
    selTitle, selInfo, pad, h("div", { class: "lab-row", role: "group", "aria-label": "Turn the chosen object" }, turnL, turnR), tipRow,
    h("fieldset", { class: "lab-fieldset" }, h("legend", {}, "Colour"), swatches), placeRow, animLabel, spinBtn, motionNote, doneBtn);
  const hint = h("p", { class: "lab-small lab-muted" }, "Choose an object on the table or in the list to move, turn, recolour or tuck into the tray.");

  function renderSelected() {
    const s = model.selected;
    selected.hidden = !s; hint.hidden = !!s;
    if (!s) return;
    selTitle.textContent = model.label(s);
    selInfo.textContent = `${colorName(s.color)}, ${model.where(s)}, turned ${s.rot}°${s.tilt ? `, tipped ${s.tilt}°` : ""}`;
    swatches.querySelectorAll(".lab-swatch").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.color === s.color)));
    placeSel.replaceChildren(h("option", { value: "table" }, "On the table"), ...SLOT_POS.map((_, i) => {
      const occ = model.occupant(i);
      return h("option", { value: String(i), disabled: occ && occ !== s ? true : null }, `Tray cup ${i + 1}${occ && occ !== s ? " (taken)" : ""}`);
    }));
    placeSel.value = s.slot == null ? "table" : String(s.slot);
    const reduced = motionReduced(), k = KINDS[s.kind];
    animChk.checked = !!s.animate; animChk.disabled = reduced;
    animLabel.querySelector("span").textContent = `Let it ${ANIM_WORDS[k.anim]}`;
    spinBtn.hidden = reduced || !(k.anim === "spin" || k.anim === "turn");
    motionNote.hidden = !reduced;
    tipRow.hidden = view !== "3d";
  }

  // ---- global actions ----------------------------------------------------------------------------------------------------
  const stopBtn = h("button", { class: "lab-btn", type: "button", onclick: () => { inertia.clear(); const any = model.stopAll(); kick(); say(any ? "All movement stopped" : "Nothing was moving"); } }, "Stop all movement");
  const resetBtn = h("button", { class: "lab-btn", type: "button", onclick: () => { inertia.clear(); model.reset(); kick(); say("Table reset"); } }, "Reset the table");

  root.append(
    h("h2", { class: "lab-h2", tabindex: "-1" }, "Sensory Table"),
    h("p", { class: "lab-lede" }, "A few objects to turn over, line up and recolour. These are only pictures, so they don’t give real touch or pressure, and that’s okay: use them however you like, or not at all."),
    h("details", { class: "lab-sec", open: true }, h("summary", {}, "Objects"), modeRow, modeNote, list, hint, selected, h("p", { class: "lab-small lab-muted" }, KEY_HELP)),
    h("div", { class: "lab-row lab-wrap" }, stopBtn, resetBtn),
    env.strategy("lab-sensory-table", "Sensory Table"));
  setMode("move");

  model.on((kind, detail) => {
    if (kind === "move") { syncViews(); renderSelected(); renderList(); return; }
    syncViews(); renderList(); renderSelected();
    if (kind === "select" && detail) say(`${model.describe(detail)} chosen`);
  });

  // ---- keyboard ----------------------------------------------------------------------------------------------------------
  const selectRel = d => { const i = model.items.findIndex(o => o.id === model.selectedId); model.select(model.items[(i + d + model.items.length) % model.items.length].id); };
  function onKey(e) {
    if (e.target.matches?.("input, textarea, select")) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.key, s = model.selected;
    if (k.startsWith("Arrow")) {
      e.preventDefault();
      if (!s) { selectRel(1); return; }
      if (mode === "move") {
        const d = e.shiftKey ? 0.3 : 0.12;
        const dx = k === "ArrowLeft" ? -d : k === "ArrowRight" ? d : 0, dz = k === "ArrowUp" ? -d : k === "ArrowDown" ? d : 0;
        if (model.nudge(s.id, dx, dz)) sayLater(s.id); else say("That is the edge of the table.");
      } else if (k === "ArrowLeft") turnSel(-TURN_STEP);
      else if (k === "ArrowRight") turnSel(TURN_STEP);
      else if (view === "3d") tipSel(k === "ArrowUp" ? -TILT_STEP : TILT_STEP);
    } else if (k === "t" || k === "T") { e.preventDefault(); setMode(mode === "move" ? "turn" : "move"); }
    else if (k === "n" || k === "N" || k === "]") { e.preventDefault(); selectRel(1); }
    else if (k === "p" || k === "P" || k === "[") { e.preventDefault(); selectRel(-1); }
    else if (k === " " && s && !motionReduced() && (KINDS[s.kind].anim === "spin" || KINDS[s.kind].anim === "turn")) { e.preventDefault(); inertia.set(s.id, 420); kick(); say(`${model.label(s)} is spinning`); }
    else if (k === "Escape" && s) { e.preventDefault(); model.select(null); say("No object chosen"); }
  }
  const surface = (el, label) => { el.setAttribute("role", "application"); el.setAttribute("tabindex", "0"); el.setAttribute("aria-label", `${label} ${KEY_HELP}`); el.addEventListener("keydown", onKey); };
  const unsurface = el => { el?.removeEventListener("keydown", onKey); el?.removeAttribute("aria-label"); if (el && !el.classList.contains("lab-board")) { el.removeAttribute("role"); el.removeAttribute("tabindex"); } };

  function wire(v) {
    v.onDragEnd = (id, moved, m) => { const it = model.get(id); if (it && moved && m === "move") say(`${model.label(it)} placed ${model.where(it)}`); if (it && moved && m === "turn") say(`${model.label(it)} turned`); renderList(); renderSelected(); };
    v.onTapPlace = id => { const it = model.get(id); if (it) say(`${model.label(it)} moved ${model.where(it)}`); };
    v.onFlick = (id, vel) => { inertia.set(id, vel); kick(); const it = model.get(id); if (it) say(`${model.label(it)} is spinning. It will slow down on its own.`); };
    v.onTurning = () => {};
    v.onTurned = () => { renderSelected(); renderList(); };
  }
  async function ensure3D() {
    if (view3d) return true;
    const stage = env.getStage?.(); if (!stage) return false;
    const lib = await env.loadLib(); if (!lib) return false;
    const { createTable3D } = await import("./table-3d.js");
    view3d = createTable3D({ model, stage, lib, getMode, canFlick });
    wire(view3d);
    return true;
  }

  const api = {
    id: "table", title: "Sensory Table", panel: root,
    async setView(v) {
      view = v; root.classList.toggle("is-3d", v === "3d"); tipRow.hidden = v !== "3d";
      if (v === "3d") {
        let ok = false;
        try { ok = await ensure3D(); } catch (err) { console.warn("3D table unavailable", err); }
        if (!ok) { env.fallbackTo2d("The 3D table couldn't start, so the simple view is shown. Everything works the same."); return; }
        if (view !== "3d" || !active) return;
        env.surface("3d"); surface(env.getStage().canvas, "Sensory table, 3D view."); env.getStage().canvas.dataset.mode = mode;
        view3d.activate();
      } else {
        unsurface(env.getStage?.()?.canvas);
        env.surface("2d");
        if (!board2d) { board2d = createTable2D({ model, host: env.board2dHost, getMode, canFlick }); surface(board2d.el, "Sensory table, seen from above."); wire(board2d); board2d.el.dataset.mode = mode; }
        board2d.el.removeAttribute("hidden"); board2d.sync(offsets);
      }
    },
    activate(v) { active = true; root.hidden = false; renderList(); renderSelected(); kick(); return api.setView(v); },
    deactivate() {
      active = false; root.hidden = true; clearTimeout(moveTimer);
      cancelAnimationFrame(raf); raf = 0; lastTs = 0;
      unsurface(env.getStage?.()?.canvas);
      if (board2d) board2d.el.setAttribute("hidden", "");
    },
    dispose() { api.deactivate(); view3d?.dispose(); board2d?.dispose(); root.remove(); },
  };
  return api;
}
