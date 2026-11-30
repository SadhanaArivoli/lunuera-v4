// Thoughts & Feelings Box station. All text is real HTML (inputs, textarea, buttons). Cards and any
// reflection stay in memory only; they are written to this device only when the person presses
// "Keep on this device", and can be discarded at any time. Nothing is interpreted or advised.
import { h, readStore, writeStore, KEYS } from "./lab-common.js";
import { BoxModel, FEELINGS, CARD_COLORS, LIMITS, cardHex, cardColorName, sanitizeSavedCards, normalizeLabel } from "./box-model.js";

export function createBoxStation(env) {
  const model = new BoxModel(readStore(KEYS.box, []));
  let board2d = null, view3d = null, view = "2d", active = false, label = "", color = "sage", confirming = false;

  const root = h("div", { class: "lab-panel-inner", hidden: true });
  env.panelHost.append(root);
  const say = m => env.announce(m);
  const persist = () => writeStore(KEYS.box, model.savedCards());

  // ---- 1. choose or write a feeling, then place the card ---------------------------------------------------
  const chips = h("div", { class: "lab-chips", role: "group", "aria-label": "Feelings you can choose" }, FEELINGS.map(([name, col]) =>
    h("button", { class: "lab-chip", type: "button", "aria-pressed": "false", dataset: { feeling: name }, onclick: () => chooseFeeling(name, col) }, name)));
  const custom = h("input", { id: "box-custom", type: "text", maxlength: String(LIMITS.label), autocomplete: "off", placeholder: "Or write your own word", oninput: e => { label = normalizeLabel(e.target.value); chips.querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", "false")); refreshPlace(); } });
  const swatches = h("div", { class: "lab-swatches", role: "group", "aria-label": "Card colour (just decoration; colours don't mean anything)" }, CARD_COLORS.map(([id, name, hex]) =>
    h("button", { class: "lab-swatch", type: "button", "aria-label": name, title: name, dataset: { color: id }, style: `--sw:${hex}`, onclick: () => { color = id; refreshSwatches(); } })));
  const placeBtn = h("button", { class: "lab-btn lab-primary", type: "button", disabled: true, onclick: () => placeCard() }, "Place the card in the box");
  function chooseFeeling(name, col) {
    label = name; custom.value = ""; color = col;
    chips.querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.feeling === name)));
    refreshSwatches(); refreshPlace();
  }
  function refreshSwatches() { swatches.querySelectorAll(".lab-swatch").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.color === color))); }
  function refreshPlace() { placeBtn.disabled = !label; }
  function placeCard() {
    const c = model.place(label, color);
    if (!c) { say(`The box is full (${LIMITS.cards} cards). Take one out and discard it to make room.`); return; }
    label = ""; custom.value = ""; chips.querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", "false")); refreshPlace();
    say(`Card “${c.label}” placed in the box. It is only here for this visit unless you keep it.`);
  }

  // ---- 2. what's in the box --------------------------------------------------------------------------------------
  const list = h("ul", { class: "lab-list", "aria-label": "Cards in the box" });
  const listEmpty = h("p", { class: "lab-small lab-muted" }, "The box is empty. Cards you place appear here.");
  const lidBtn = h("button", { class: "lab-btn", type: "button", "aria-pressed": "false", onclick: () => model.setBoxOpen(!model.boxOpen) }, "Open the box");
  function renderList() {
    const fid = list.contains(document.activeElement) ? document.activeElement.dataset.id : null;
    list.replaceChildren(...model.cards.map(c => h("li", {}, h("button", { class: "lab-listitem", type: "button", dataset: { id: c.id }, "aria-pressed": String(model.openId === c.id), onclick: () => model.takeOut(c.id) },
      h("span", { class: "lab-card-chip", style: `--sw:${cardHex(c.color)}`, "aria-hidden": "true" }),
      h("span", { class: "lab-li-text" }, h("b", {}, c.label), h("small", {}, c.saved ? (c.dirty ? "Saved on this device · unsaved changes" : "Saved on this device") : "Only for this visit"))))));
    list.hidden = !model.cards.length; listEmpty.hidden = !!model.cards.length;
    lidBtn.textContent = model.boxOpen ? "Close the box" : "Open the box";
    lidBtn.setAttribute("aria-pressed", String(model.boxOpen));
    if (fid) list.querySelector(`[data-id="${fid}"]`)?.focus({ preventScroll: true });
  }

  // ---- 3. reading / reflecting on a card ----------------------------------------------------------------------------
  const review = h("section", { class: "lab-sel-box", "aria-labelledby": "box-review-h", hidden: true });
  function renderReview() {
    const c = model.opened;
    review.hidden = !c;
    if (!c) { review.replaceChildren(); return; }
    const ta = h("textarea", { id: "box-reflection", rows: "5", maxlength: String(LIMITS.reflection), placeholder: "A few words, if you want. Totally optional.", oninput: e => { model.setReflection(c.id, e.target.value); count.textContent = `${e.target.value.length} / ${LIMITS.reflection}`; renderActions(); renderListSoft(); } });
    ta.value = c.reflection;
    const count = h("span", { class: "lab-small lab-muted" }, `${c.reflection.length} / ${LIMITS.reflection}`);
    const actions = h("div", { class: "lab-row lab-wrap" });
    const note = h("p", { class: "lab-small", role: "status" });
    function renderActions() {
      note.textContent = c.saved ? (c.dirty ? "Saved on this device. You have changes that aren’t saved yet." : "Saved on this device.") : "Not saved. This card and anything you write disappear when you leave the lab, unless you keep it.";
      if (confirming) {
        actions.replaceChildren(h("p", { class: "lab-small", style: "flex-basis:100%" }, c.saved ? "Remove this card from the box and from this device?" : "Discard this card and anything you wrote?"),
          h("button", { class: "lab-btn lab-danger", type: "button", onclick: () => doDiscard(c) }, "Yes, discard"),
          h("button", { class: "lab-btn", type: "button", onclick: () => { confirming = false; renderActions(); } }, "No, keep it for now"));
        return;
      }
      actions.replaceChildren(
        h("button", { class: "lab-btn lab-primary", type: "button", disabled: c.saved && !c.dirty ? true : null, onclick: () => { if (model.keep(c.id) && persist()) say(`Card “${c.label}” kept on this device`); else say("Couldn’t save on this device (storage may be blocked)."); renderActions(); } }, c.saved ? (c.dirty ? "Update the saved card" : "Kept on this device") : "Keep on this device"),
        h("button", { class: "lab-btn", type: "button", onclick: () => { model.putBack(); say("Card put back in the box"); } }, "Put it back in the box"),
        h("button", { class: "lab-btn lab-danger", type: "button", onclick: () => { confirming = true; renderActions(); actions.querySelector("button")?.focus(); } }, "Discard card…"));
    }
    review.replaceChildren(
      h("h3", { class: "lab-h3", id: "box-review-h" }, "A card you took out"),
      h("div", { class: "lab-bigcard", style: `--sw:${cardHex(c.color)}` }, h("span", {}, c.label), h("small", {}, cardColorName(c.color))),
      h("label", { class: "lab-field", for: "box-reflection" }, "Private reflection (optional)", ta), count,
      h("p", { class: "lab-small lab-muted" }, "Only you can see this on this device. It isn’t analysed, shared or added to My Luneura."),
      note, actions);
    renderActions();
  }
  function renderListSoft() { /* update the 'unsaved changes' wording without rebuilding the textarea */ renderList(); }
  function doDiscard(c) {
    const wasSaved = c.saved;
    model.discard(c.id); confirming = false;
    if (wasSaved) persist();
    say(`Card “${c.label}” discarded${wasSaved ? " and removed from this device" : ""}`);
  }

  // ---- strategy + assemble ---------------------------------------------------------------------------------------------
  root.append(
    h("h2", { class: "lab-h2", tabindex: "-1" }, "Thoughts & Feelings Box"),
    h("p", { class: "lab-lede" }, "A small keepsake box for naming a feeling on a card. Use a word from the list, write your own, or skip it entirely. There are no right feelings and nothing here is interpreted."),
    h("p", { class: "lab-small" }, "Cards and anything you write stay in this browser. Unless you press “Keep on this device”, they’re gone when you leave the lab."),
    h("details", { class: "lab-sec", open: true }, h("summary", {}, "Make a card"),
      chips, h("label", { class: "lab-field", for: "box-custom" }, "Your own word", custom),
      h("fieldset", { class: "lab-fieldset" }, h("legend", {}, "Card colour"), swatches), placeBtn),
    h("details", { class: "lab-sec", open: true }, h("summary", {}, "In the box"), lidBtn, listEmpty, list, review),
    env.strategy("lab-feelings-box", "Thoughts & Feelings Box"));
  chooseFeeling("Calm", "sage"); label = ""; chips.querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", "false")); refreshPlace();

  // ---- 2D picture of the box (simple view) -------------------------------------------------------------------------------------
  const pic = h("div", { class: "lab-box2d", hidden: true });
  function renderPic() {
    const shown = model.cards.slice(-9);
    const cards = shown.map((c, i) => {
      const x = 52 + i * 20, out = model.openId === c.id;
      return `<g class="lab-box2d-card${out ? " is-out" : ""}" data-id="${c.id}" transform="translate(${x} ${out ? -34 : 0})"><rect x="0" y="40" width="62" height="86" rx="6" fill="#fbf6ec" stroke="#d9cdb6"/><rect x="6" y="46" width="50" height="20" rx="4" fill="${cardHex(c.color)}"/></g>`;
    }).join("");
    pic.innerHTML = `<svg viewBox="0 0 320 230" role="img" aria-label="A wooden keepsake box with ${model.cards.length} card${model.cards.length === 1 ? "" : "s"} in it. The box is ${model.boxOpen ? "open" : "closed"}."><ellipse cx="160" cy="214" rx="130" ry="9" fill="rgba(70,55,95,.14)"/>
      ${model.boxOpen ? cards : ""}
      <rect x="28" y="110" width="264" height="92" rx="10" fill="#d6ac7e"/><rect x="28" y="140" width="264" height="22" fill="#bdb1d6"/><rect x="146" y="124" width="28" height="22" rx="4" fill="#c9a45c"/>
      ${model.boxOpen ? `<path d="M32 108 L48 58 L272 58 L288 108Z" fill="#c99c6e"/>` : `<rect x="22" y="92" width="276" height="26" rx="9" fill="#c99c6e"/><ellipse cx="160" cy="92" rx="52" ry="8" fill="#bdb1d6"/>`}</svg>`;
    pic.querySelectorAll(".lab-box2d-card").forEach(g => { g.style.cursor = "pointer"; g.addEventListener("click", () => model.takeOut(g.dataset.id)); });
  }
  env.board2dHost.append(pic);

  model.on(kind => {
    if (kind === "close" || kind === "discard" || kind === "place") confirming = false;
    renderList(); renderPic(); view3d?.sync();
    if (kind === "open" || kind === "close" || kind === "discard" || kind === "keep") renderReview();
    if (kind === "open") { setTimeout(() => root.querySelector("#box-reflection")?.focus({ preventScroll: true }), 0); say(`Card “${model.opened.label}” taken out`); }
    if (kind === "lid") say(model.boxOpen ? "Box opened" : "Box closed");
  });

  async function ensure3D() {
    if (view3d) return true;
    const stage = env.getStage?.(); if (!stage) return false;
    const lib = await env.loadLib(); if (!lib) return false;
    const { createBox3D } = await import("./box-3d.js");
    view3d = createBox3D({ model, stage, lib, reduced: () => document.documentElement.classList.contains("reduce-motion") || matchMedia("(prefers-reduced-motion: reduce)").matches,
      onPickCard: id => model.takeOut(id), onToggleLid: () => model.setBoxOpen(!model.boxOpen) });
    return true;
  }

  const api = {
    id: "box", title: "Thoughts & Feelings Box", panel: root,
    async setView(v) {
      view = v;
      if (v === "3d") {
        let ok = false;
        try { ok = await ensure3D(); } catch (err) { console.warn("3D box unavailable", err); }
        if (!ok) { env.fallbackTo2d("The 3D box couldn't start, so the simple view is shown. Everything works the same."); return; }
        if (view !== "3d" || !active) return;
        const st = env.getStage();
        st.canvas.setAttribute("role", "img"); st.canvas.setAttribute("aria-label", "A wooden keepsake box with a hinged lid. Use the controls beside it to open it, place cards and read them.");
        env.surface("3d"); pic.hidden = true; view3d.activate();
      } else {
        const st = env.getStage?.(); if (st) { st.canvas.removeAttribute("role"); st.canvas.removeAttribute("aria-label"); }
        env.surface("2d"); pic.hidden = false; renderPic();
      }
    },
    activate(v) { active = true; root.hidden = false; renderList(); renderReview(); return api.setView(v); },
    deactivate() {
      active = false; root.hidden = true; pic.hidden = true;
      const st = env.getStage?.(); if (st) { st.canvas.removeAttribute("role"); st.canvas.removeAttribute("aria-label"); }
    },
    dispose() { api.deactivate(); view3d?.dispose(); pic.remove(); root.remove(); },
  };
  return api;
}
