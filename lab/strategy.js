// "Keep a note about this activity": the only place the lab touches the existing Support Kit / My
// Luneura data. Every step is a separate, explicit click, and finishing an activity never marks it
// as helpful. It saves a reference to the *strategy* (its name and an optional outcome), never a
// garden layout or a written reflection.
import { h } from "./lab-common.js";

const OUTCOMES = [["yes", "Worked well"], ["little", "Helped a little"], ["unsure", "Not sure yet"], ["no", "Did not help"]];

export function createStrategyPanel({ itemId, name, api, announce }) {
  const status = h("p", { class: "lab-small", role: "status" });
  const kitBtn = h("button", { class: "lab-btn", type: "button", "aria-pressed": "false" });
  const outcomeRow = h("div", { class: "lab-seg", role: "group", "aria-label": `How did ${name} go? Only if you want to note it.` });
  const keepBtn = h("button", { class: "lab-btn", type: "button" }, "Also keep this in My Luneura");
  const when = h("div", { class: "lab-keep-more" },
    h("p", { class: "lab-small" }, "How did it feel? Choose only if you want to; you can change or clear it any time in the Support Kit."),
    outcomeRow, keepBtn);

  function refresh() {
    const s = api.getStatus(itemId);
    kitBtn.setAttribute("aria-pressed", String(s.inKit));
    kitBtn.textContent = s.inKit ? `Remove ${name} from my Support Kit` : `Add ${name} to my Support Kit`;
    when.hidden = !s.inKit;
    outcomeRow.replaceChildren(...OUTCOMES.map(([v, label]) => h("button", {
      class: "lab-chip", type: "button", "aria-pressed": String(s.outcome === v),
      onclick: () => {
        api.setOutcome(itemId, s.outcome === v ? "" : v);
        announce(s.outcome === v ? "Note cleared" : `Noted: ${label}`);
        refresh();
      },
    }, label)));
    keepBtn.disabled = s.kept;
    keepBtn.textContent = s.kept ? "Kept in My Luneura" : "Also keep this in My Luneura";
    status.textContent = s.inKit
      ? `${name} is in your Support Kit.${s.kept ? " A reference is kept in My Luneura." : ""}`
      : "Not saved anywhere.";
  }

  kitBtn.addEventListener("click", () => {
    const s = api.getStatus(itemId);
    if (s.inKit) { api.removeFromKit(itemId); announce(`${name} removed from your Support Kit`); }
    else { api.addToKit(itemId); announce(`${name} added to your Support Kit`); }
    refresh();
  });
  keepBtn.addEventListener("click", () => {
    api.keep(itemId);
    announce("A reference to this activity was kept in My Luneura");
    refresh();
  });

  const el = h("details", { class: "lab-keep" },
    h("summary", {}, "Keep a note about this activity (optional)"),
    h("p", { class: "lab-small" }, "Nothing is saved unless you choose it here. Finishing an activity doesn't mean it helped, and that's fine either way."),
    kitBtn, when, status,
    h("p", { class: "lab-small lab-muted" }, "This saves only the name of the activity and your note. Garden arrangements and written cards are saved separately, and only when you choose."));
  refresh();
  el.refresh = refresh;
  return el;
}
