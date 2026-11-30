// Grounding Garden: the station's controller and control panel. One Garden model, rendered either by
// garden-3d.js (WebGL) or garden-2d.js (SVG); every action is reachable from real HTML controls and
// from the keyboard, so dragging is never required.
import { h, readStore, writeStore, KEYS, rovingList } from "./lab-common.js";
import { Garden, TYPES, GROUPS, TYPE_ORDER, PALETTES, FINISHES, colorHex, colorName, ROTATE_STEP, describePosition, sanitizeSaved, addSaved, removeSaved, PROMPTS, MAX_ITEMS } from "./garden-model.js";
import { GARDEN_GLYPHS, glyphSvg } from "./glyphs.js";
import { createGarden2D } from "./garden-2d.js";

const KEY_HELP = "Keyboard: arrow keys move the chosen piece (hold Shift for bigger steps), R turns it (Shift+R the other way), N and P choose the next or previous piece, Delete removes it, Ctrl or Cmd+Z undoes, Escape lets go.";

export function createGardenStation(env) {
  const garden = new Garden();
  let saved = sanitizeSaved(readStore(KEYS.gardens, []));
  let board2d = null, view3d = null, view = "2d", active = false, stepLarge = false, promptsOn = false, promptIndex = 0;
  let moveTimer = 0, swatchPalette = null;

  const root = h("div", { class: "lab-panel-inner", hidden: true });
  env.panelHost.append(root);

  // ---- helpers -----------------------------------------------------------------------------------
  const say = msg => env.announce(msg);
  const sayMove = (id) => {
    clearTimeout(moveTimer);
    moveTimer = setTimeout(() => { const it = garden.get(id); if (it) say(`${garden.label(it)} is now ${describePosition(it.x, it.z)}`); }, 450);
  };
  function syncViews() { board2d?.sync(); view3d?.sync(); }
  function step(big) { return big ? 0.3 : 0.1; }

  // ---- palette (add pieces) ---------------------------------------------------------------------------
  const palette = h("div", { class: "lab-palette-groups" },
    GROUPS.map(g => h("div", { class: "lab-pgroup", role: "group", "aria-label": g },
      h("p", { class: "lab-pgroup-title" }, g),
      h("div", { class: "lab-palette" }, TYPE_ORDER.filter(t => TYPES[t].group === g).map(t =>
        h("button", { class: "lab-piece", type: "button", "aria-label": `Add ${TYPES[t].name}`, onclick: () => {
          const it = garden.add(t);
          if (!it) say(`The garden is full (${MAX_ITEMS} pieces). Remove one to add another.`);
        } }, glyphHtml(t), h("span", {}, TYPES[t].name)))))));
  function glyphHtml(t) {
    const w = document.createElement("span");
    w.className = "lab-piece-icon";
    w.innerHTML = glyphSvg(GARDEN_GLYPHS[t](colorHex(t, PALETTES[TYPES[t].palette][0][0])), 34);
    return w;
  }

  // ---- list of pieces -----------------------------------------------------------------------------------
  const list = h("ul", { class: "lab-list", "aria-label": "Pieces in your garden" });
  const listEmpty = h("p", { class: "lab-small lab-muted" }, "Your garden is empty. Add a piece above whenever you like.");
  rovingList(list, ".lab-listitem");
  function renderList() {
    const focusedId = list.contains(document.activeElement) ? document.activeElement.dataset.id : null;
    list.replaceChildren(...garden.items.map((it, i) => {
      const sel = it.id === garden.selectedId;
      const tab = sel || (garden.selectedId == null && i === 0);
      const li = h("li", {}, h("button", {
        class: "lab-listitem", type: "button", "aria-pressed": String(sel), tabindex: tab ? "0" : "-1", dataset: { id: it.id },
        onclick: () => garden.select(it.id),
      }, htmlIcon(it), h("span", { class: "lab-li-text" }, h("b", {}, garden.label(it)), h("small", {}, `${colorName(it.type, it.color)} · ${describePosition(it.x, it.z)}`))));
      return li;
    }));
    listEmpty.hidden = garden.items.length > 0;
    list.hidden = garden.items.length === 0;
    if (focusedId) list.querySelector(`[data-id="${focusedId}"]`)?.focus({ preventScroll: true });
  }
  function htmlIcon(it) {
    const w = document.createElement("span");
    w.className = "lab-piece-icon small";
    w.innerHTML = glyphSvg(GARDEN_GLYPHS[it.type](colorHex(it.type, it.color)), 30);
    return w;
  }

  // ---- selected piece controls -----------------------------------------------------------------------------
  const selTitle = h("h3", { class: "lab-h3", id: "garden-sel-h" });
  const selPos = h("p", { class: "lab-small", "aria-live": "off" });
  const swatches = h("div", { class: "lab-swatches", role: "group", "aria-label": "Colour" });
  const finishSel = h("select", { id: "garden-finish", onchange: e => { const s = garden.selected; if (s && garden.setFinish(s.id, e.target.value)) say(`Finish: ${e.target.selectedOptions[0].text}`); } },
    FINISHES.map(f => h("option", { value: f[0] }, f[1])));
  const finishRow = h("label", { class: "lab-field", for: "garden-finish" }, "Finish", finishSel);
  const moveBtn = (label, dx, dz, glyph) => h("button", { class: "lab-btn lab-pad", type: "button", "aria-label": label, onclick: () => {
    const s = garden.selected; if (!s) return;
    if (garden.nudge(s.id, dx * step(stepLarge), dz * step(stepLarge))) sayMove(s.id); else say("That is the edge of the garden.");
  } }, glyph);
  const pad = h("div", { class: "lab-dpad", role: "group", "aria-label": "Move the chosen piece" },
    h("span"), moveBtn("Move toward the back", 0, -1, "↑"), h("span"),
    moveBtn("Move left", -1, 0, "←"), h("span", { class: "lab-dpad-dot", "aria-hidden": "true" }), moveBtn("Move right", 1, 0, "→"),
    h("span"), moveBtn("Move toward the front", 0, 1, "↓"), h("span"));
  const stepToggle = h("label", { class: "lab-check" }, h("input", { type: "checkbox", onchange: e => { stepLarge = e.target.checked; } }), "Bigger steps");
  const rotateRow = h("div", { class: "lab-row", role: "group", "aria-label": "Turn the chosen piece" },
    h("button", { class: "lab-btn", type: "button", onclick: () => rotateSel(-ROTATE_STEP) }, "↺ Turn left"),
    h("button", { class: "lab-btn", type: "button", onclick: () => rotateSel(ROTATE_STEP) }, "Turn right ↻"));
  const removeBtn = h("button", { class: "lab-btn lab-danger", type: "button", onclick: () => removeSel() }, "Remove this piece");
  const doneBtn = h("button", { class: "lab-btn", type: "button", onclick: () => { garden.select(null); say("No piece chosen"); } }, "Done with this piece");
  const selected = h("section", { class: "lab-sel-box", "aria-labelledby": "garden-sel-h" },
    selTitle, selPos, pad, stepToggle, rotateRow,
    h("fieldset", { class: "lab-fieldset" }, h("legend", {}, "Colour"), swatches), finishRow,
    h("div", { class: "lab-row" }, doneBtn, removeBtn));
  const selectedHint = h("p", { class: "lab-small lab-muted" }, "Choose a piece in the garden or in the list to move, turn or recolour it. Or tap an empty spot to move the chosen piece there.");

  function rotateSel(deg) {
    const s = garden.selected; if (!s) return;
    garden.rotate(s.id, deg); say(`${garden.label(s)} turned to ${s.rot} degrees`);
  }
  function removeSel() {
    const s = garden.selected; if (!s) return;
    const name = garden.label(s);
    garden.remove(s.id);
    say(`${name} removed. You can undo this.`);
  }
  function renderSelected() {
    const s = garden.selected;
    selected.hidden = !s; selectedHint.hidden = !!s;
    if (!s) return;
    const t = TYPES[s.type];
    selTitle.textContent = garden.label(s);
    selPos.textContent = `${colorName(s.type, s.color)}, ${describePosition(s.x, s.z)}, turned ${s.rot}°`;
    if (swatchPalette !== t.palette) {
      swatchPalette = t.palette;
      swatches.replaceChildren(...PALETTES[t.palette].map(([id, name, hex]) => h("button", {
        class: "lab-swatch", type: "button", "aria-label": name, title: name, dataset: { color: id }, style: `--sw:${hex}`,
        onclick: () => { const cur = garden.selected; if (cur && garden.setColor(cur.id, id)) say(`Colour: ${name}`); },
      })));
    }
    swatches.querySelectorAll(".lab-swatch").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.color === s.color)));
    finishRow.hidden = !t.finish;
    finishSel.value = s.finish;
  }

  // ---- undo / reset / clear ----------------------------------------------------------------------------------------
  const undoBtn = h("button", { class: "lab-btn", type: "button", onclick: () => doUndo() }, "Undo");
  function doUndo() { if (garden.undo()) say("Undone"); else say("Nothing to undo"); }
  const resetBtn = h("button", { class: "lab-btn", type: "button", onclick: () => { garden.reset(); say("Garden reset to the starting arrangement. You can undo this."); } }, "Reset garden");
  const clearBtn = h("button", { class: "lab-btn", type: "button", onclick: () => { garden.clear(); say("Garden cleared. You can undo this."); } }, "Clear everything");
  const camRow = h("div", { class: "lab-seg", role: "group", "aria-label": "Camera angle", id: "garden-cam" },
    h("button", { class: "lab-chip", type: "button", "aria-pressed": "true", dataset: { p: "angled" }, onclick: () => setPreset("angled") }, "Angled view"),
    h("button", { class: "lab-chip", type: "button", "aria-pressed": "false", dataset: { p: "above" }, onclick: () => setPreset("above") }, "From above"));
  function setPreset(p) {
    view3d?.setPreset(p);
    camRow.querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.p === p)));
  }

  // ---- saved arrangements (explicit) -------------------------------------------------------------------------------------
  const nameInput = h("input", { id: "garden-name", type: "text", maxlength: "40", placeholder: "Name (optional)", autocomplete: "off" });
  const savedList = h("ul", { class: "lab-saved", "aria-label": "Saved garden arrangements" });
  const saveStatus = h("p", { class: "lab-small", role: "status" });
  function renderSaved() {
    savedList.replaceChildren(...saved.map(s => h("li", {},
      h("span", { class: "lab-li-text" }, h("b", {}, s.name), h("small", {}, `${s.items.length} pieces · ${new Date(s.savedAt).toLocaleDateString()}`)),
      h("button", { class: "lab-btn", type: "button", onclick: () => {
        garden.load(s.items, { undoable: true }); say(`Opened ${s.name}. You can undo this.`);
      } }, "Open", h("span", { class: "lab-sr" }, ` ${s.name}`)),
      h("button", { class: "lab-btn lab-danger", type: "button", onclick: () => {
        saved = removeSaved(saved, s.id); writeStore(KEYS.gardens, saved); renderSaved(); say(`${s.name} deleted from this device`);
      } }, "Delete", h("span", { class: "lab-sr" }, ` ${s.name}`)))));
    savedList.hidden = saved.length === 0;
    saveStatus.textContent = saved.length ? "" : "No saved arrangements yet.";
  }
  const saveBtn = h("button", { class: "lab-btn lab-primary", type: "button", onclick: () => {
    if (!garden.items.length) { say("There's nothing in the garden to save yet."); return; }
    saved = addSaved(saved, nameInput.value, garden.items);
    if (!writeStore(KEYS.gardens, saved)) { saveStatus.textContent = "Couldn't save on this device (storage may be blocked)."; return; }
    nameInput.value = ""; renderSaved();
    saveStatus.textContent = `Saved "${saved[0].name}" on this device.`;
    say(`Arrangement saved on this device as ${saved[0].name}`);
  } }, "Save this arrangement");

  // ---- gentle prompts (optional, skippable, never tracked) ------------------------------------------------------------------
  const promptText = h("p", { class: "lab-prompt", "aria-live": "polite" });
  const promptBox = h("div", { class: "lab-prompt-box", hidden: true }, promptText,
    h("div", { class: "lab-row" },
      h("button", { class: "lab-btn", type: "button", onclick: () => { promptIndex = (promptIndex + 1) % PROMPTS.length; promptText.textContent = PROMPTS[promptIndex]; } }, "Another one"),
      h("button", { class: "lab-btn", type: "button", onclick: () => setPrompts(false) }, "Hide prompts")));
  const promptToggle = h("input", { type: "checkbox", id: "garden-prompts", onchange: e => setPrompts(e.target.checked) });
  function setPrompts(on) {
    promptsOn = on; promptToggle.checked = on; promptBox.hidden = !on;
    if (on) promptText.textContent = PROMPTS[promptIndex];
  }

  // ---- assemble panel -----------------------------------------------------------------------------------------------------------
  const strategy = env.strategy("lab-garden", "Grounding Garden");
  const keyHelp = h("p", { class: "lab-small lab-muted", id: "garden-help" }, KEY_HELP);
  root.append(
    h("h2", { class: "lab-h2" }, "Grounding Garden"),
    h("p", { class: "lab-lede" }, "A small garden to arrange at your own pace. There's no goal, no score and no wrong way. Stop whenever you like."),
    h("details", { class: "lab-sec", open: true }, h("summary", {}, "Add pieces"), palette),
    h("details", { class: "lab-sec", open: true }, h("summary", {}, "Your garden"),
      listEmpty, list, selectedHint, selected,
      h("div", { class: "lab-row lab-wrap" }, undoBtn, resetBtn, clearBtn),
      h("div", { class: "lab-view3d-only" }, h("p", { class: "lab-small" }, "Camera"), camRow),
      keyHelp),
    h("details", { class: "lab-sec" }, h("summary", {}, "Save an arrangement and come back to it"),
      h("p", { class: "lab-small" }, "Only saved when you press the button, on this device only."),
      h("div", { class: "lab-row" }, h("label", { class: "lab-sr", for: "garden-name" }, "Arrangement name"), nameInput, saveBtn),
      saveStatus, savedList),
    h("details", { class: "lab-sec" }, h("summary", {}, "Gentle prompts (optional)"),
      h("p", { class: "lab-small" }, "Short ideas for noticing what's around you. They're optional, you can skip any of them, and nothing is tracked."),
      h("label", { class: "lab-check" }, promptToggle, "Show gentle prompts"), promptBox),
    strategy);

  // ---- events from the model --------------------------------------------------------------------------------------------------------
  garden.on((kind, detail) => {
    if (kind === "move") { syncViews(); renderSelected(); renderList(); return; }
    syncViews();
    renderList(); renderSelected();
    undoBtn.disabled = !garden.canUndo();
    if (kind === "select" && detail) say(`${garden.describe(detail)} chosen`);
    if (kind === "add") say(`${garden.label(detail)} added`);
  });
  undoBtn.disabled = true;

  // ---- keyboard (shared by the 3D canvas and the simple board) ------------------------------------------------------------------------------
  function selectRelative(d) {
    if (!garden.items.length) return;
    const i = garden.items.findIndex(o => o.id === garden.selectedId);
    const n = garden.items[(i + d + garden.items.length) % garden.items.length];
    garden.select(n.id);
  }
  function onKey(e) {
    if (e.target.matches?.("input, textarea, select")) return;
    const k = e.key, s = garden.selected;
    if ((e.ctrlKey || e.metaKey) && k.toLowerCase() === "z") { e.preventDefault(); doUndo(); return; }
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (k.startsWith("Arrow")) {
      e.preventDefault();
      if (!s) { selectRelative(1); return; }
      const d = step(e.shiftKey || stepLarge);
      const dx = k === "ArrowLeft" ? -d : k === "ArrowRight" ? d : 0, dz = k === "ArrowUp" ? -d : k === "ArrowDown" ? d : 0;
      if (garden.nudge(s.id, dx, dz)) sayMove(s.id); else say("That is the edge of the garden.");
    } else if (k === "n" || k === "N" || k === "]") { e.preventDefault(); selectRelative(1); }
    else if (k === "p" || k === "P" || k === "[") { e.preventDefault(); selectRelative(-1); }
    else if ((k === "r" || k === "R") && s) { e.preventDefault(); rotateSel(e.shiftKey ? -ROTATE_STEP : ROTATE_STEP); }
    else if ((k === "Delete" || k === "Backspace") && s) { e.preventDefault(); removeSel(); }
    else if (k === "Escape" && s) { e.preventDefault(); garden.select(null); say("No piece chosen"); }
  }

  function describeSurface(el, label) {
    el.setAttribute("role", "application");
    el.setAttribute("tabindex", "0");
    el.setAttribute("aria-label", `${label} ${KEY_HELP}`);
    el.addEventListener("keydown", onKey);
  }
  function releaseCanvas(stage) {
    if (!stage) return;
    stage.canvas.removeEventListener("keydown", onKey);
    ["role", "aria-label", "tabindex"].forEach(a => stage.canvas.removeAttribute(a));
  }

  function wireView(v) {
    v.onDragEnd = (id, moved) => { if (moved) { const it = garden.get(id); if (it) say(`${garden.label(it)} placed ${describePosition(it.x, it.z)}`); renderList(); } };
    v.onTapPlace = id => { const it = garden.get(id); if (it) say(`${garden.label(it)} moved ${describePosition(it.x, it.z)}`); };
  }

  async function ensure3D() {
    if (view3d) return true;
    const stage = env.getStage?.();
    if (!stage) return false;
    const lib = await env.loadLib();
    if (!lib) return false;
    const { createGarden3D } = await import("./garden-3d.js");
    view3d = createGarden3D({ garden, stage, lib });
    wireView(view3d);
    return true;
  }

  const api = {
    id: "garden", title: "Grounding Garden", panel: root,
    async setView(v) {
      view = v;
      root.classList.toggle("is-3d", v === "3d");
      if (v === "3d") {
        let ok = false;
        try { ok = await ensure3D(); } catch (err) { console.warn("3D garden unavailable", err); }
        if (!ok) { env.fallbackTo2d("The 3D garden couldn't start, so the simple view is shown. Everything works the same."); return; }
        if (view !== "3d" || !active) return;
        env.surface("3d");
        describeSurface(env.getStage().canvas, "Garden, 3D view.");
        view3d.activate();
      } else {
        releaseCanvas(env.getStage?.());
        env.surface("2d");
        if (!board2d) { board2d = createGarden2D({ garden, host: env.board2dHost }); describeSurface(board2d.el, "Garden, seen from above."); wireView(board2d); }
        board2d.el.removeAttribute("hidden");
        board2d.sync();
      }
    },
    activate(v) {
      active = true;
      root.hidden = false;
      renderList(); renderSelected(); renderSaved();
      return api.setView(v);
    },
    deactivate() {
      active = false; root.hidden = true; clearTimeout(moveTimer);
      releaseCanvas(env.getStage?.());
      if (board2d) board2d.el.setAttribute("hidden", "");
    },
    dispose() {
      api.deactivate();
      view3d?.dispose(); board2d?.dispose(); root.remove();
    },
    _garden: garden,
  };
  return api;
}
