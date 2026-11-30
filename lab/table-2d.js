// Sensory Table: the simple top-down view of the same TableModel (no WebGL needed).
import { KINDS, MAT, TRAY, SLOT_POS, colorHex } from "./table-model.js";
import { TABLE_GLYPHS } from "./glyphs.js";

const U = 100;

export function createTable2D({ model, host, getMode, canFlick }) {
  const ns = "http://www.w3.org/2000/svg", pad = 22;
  const svgEl = document.createElementNS(ns, "svg");
  svgEl.setAttribute("viewBox", `${-(MAT.w / 2) * U - pad} ${-(MAT.d / 2) * U - pad} ${MAT.w * U + pad * 2} ${MAT.d * U + pad * 2}`);
  svgEl.setAttribute("class", "lab-board");
  svgEl.setAttribute("role", "application");
  svgEl.setAttribute("tabindex", "0");
  const cups = SLOT_POS.map(s => `<circle cx="${s.x * U}" cy="${s.z * U}" r="23" fill="#f1e6d2" stroke="#e2c79f" stroke-width="3"/>`).join("");
  svgEl.innerHTML = `
    <rect x="${-(MAT.w / 2) * U - 16}" y="${-(MAT.d / 2) * U - 16}" width="${MAT.w * U + 32}" height="${MAT.d * U + 32}" rx="18" fill="#cf9f70"/>
    <rect x="${-(MAT.w / 2) * U}" y="${-(MAT.d / 2) * U}" width="${MAT.w * U}" height="${MAT.d * U}" rx="10" fill="#cdc2e0"/>
    <rect x="${(TRAY.x - 0.95) * U}" y="${(TRAY.z - 0.6) * U}" width="190" height="120" rx="12" fill="#e2c79f" stroke="#cfae82" stroke-width="2"/>
    ${cups}
    <g class="lab-items"></g>
    <ellipse class="lab-sel" fill="none" stroke="#7b68a8" stroke-width="3" stroke-dasharray="7 5" visibility="hidden"/>`;
  host.append(svgEl);
  const layer = svgEl.querySelector(".lab-items"), sel = svgEl.querySelector(".lab-sel");
  const nodes = new Map();
  let dragging = null, tapStart = null;

  const toTable = e => {
    const pt = svgEl.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY;
    const m = svgEl.getScreenCTM(); if (!m) return null;
    const p = pt.matrixTransform(m.inverse());
    return { x: p.x / U, z: p.y / U };
  };
  function sync(offsets) {
    const live = new Set(model.items.map(i => i.id));
    for (const [id, el] of nodes) if (!live.has(id)) { el.remove(); nodes.delete(id); }
    for (const it of model.items) {
      let el = nodes.get(it.id);
      if (!el) { el = document.createElementNS(ns, "g"); el.setAttribute("class", "lab-item"); el.dataset.id = it.id; el.innerHTML = `<g class="lab-item-art"></g>`; layer.append(el); nodes.set(it.id, el); }
      if (el.dataset.color !== it.color) { el.dataset.color = it.color; el.querySelector(".lab-item-art").innerHTML = TABLE_GLYPHS[KINDS[it.kind].glyph](colorHex(it.color)); }
      const off = (offsets && offsets.get(it.id)) || { yaw: 0, roll: 0, bob: 0 };
      const s = (KINDS[it.kind].r * 2 * U) / 62;
      el.querySelector(".lab-item-art").setAttribute("transform", `scale(${s.toFixed(3)})`);
      el.setAttribute("transform", `translate(${(it.x * U).toFixed(1)} ${(it.z * U).toFixed(1)}) rotate(${(it.rot + off.yaw + off.roll).toFixed(1)})`);
      el.classList.toggle("is-selected", it.id === model.selectedId);
    }
    const s = model.selected;
    if (s) { const r = KINDS[s.kind].r * U * 1.3 + 7; sel.setAttribute("rx", r); sel.setAttribute("ry", r); sel.setAttribute("cx", s.x * U); sel.setAttribute("cy", s.z * U); sel.setAttribute("visibility", "visible"); }
    else sel.setAttribute("visibility", "hidden");
  }
  const itemOf = t => { const g = t.closest?.(".lab-item"); return g ? Number(g.dataset.id) : null; };

  function onDown(e) {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    svgEl.focus({ preventScroll: true });
    const id = itemOf(e.target), p = toTable(e);
    if (id != null && p) {
      model.select(id);
      const it = model.get(id);
      dragging = { id, dx: it.x - p.x, dz: it.z - p.z, lx: e.clientX, lt: performance.now(), vel: 0, moved: false, pointerId: e.pointerId, mode: getMode() };
      try { svgEl.setPointerCapture(e.pointerId); } catch {} svgEl.classList.add("is-grabbing"); api.onGrab?.(id);
    } else if (model.selected && getMode() === "move") tapStart = { x: e.clientX, y: e.clientY, id: model.selectedId };
  }
  function onMove(e) {
    if (!dragging || e.pointerId !== dragging.pointerId) return;
    const it = model.get(dragging.id); if (!it) return;
    if (dragging.mode === "turn") {
      const now = performance.now(), dxp = e.clientX - dragging.lx, dt = Math.max(1, now - dragging.lt);
      dragging.vel = 0.7 * dragging.vel + 0.3 * (dxp * 0.9 / dt) * 1000;
      dragging.lx = e.clientX; dragging.lt = now;
      it.rot = (((it.rot + dxp * 0.9) % 360) + 360) % 360;
      dragging.moved = true; api.onTurning?.(it); sync(); return;
    }
    const p = toTable(e); if (!p) return;
    dragging.moved = true;
    model.moveTo(dragging.id, p.x + dragging.dx, p.z + dragging.dz, { commit: false });
  }
  function onUp(e) {
    if (dragging && e.pointerId === dragging.pointerId) {
      const d = dragging; dragging = null;
      svgEl.classList.remove("is-grabbing");
      try { svgEl.releasePointerCapture(e.pointerId); } catch {}
      const it = model.get(d.id);
      if (it && d.moved && d.mode === "move") model.moveTo(d.id, it.x, it.z, { commit: true });
      if (it && d.mode === "turn" && d.moved && canFlick() && Math.abs(d.vel) > 80 && KINDS[it.kind].anim) api.onFlick?.(d.id, Math.max(-900, Math.min(900, d.vel)));
      else if (it && d.mode === "turn" && d.moved) api.onTurned?.(d.id);
      api.onDragEnd?.(d.id, d.moved, d.mode);
      return;
    }
    if (tapStart) {
      const t = tapStart; tapStart = null;
      if (Math.hypot(e.clientX - t.x, e.clientY - t.y) < 8 && t.id === model.selectedId) { const p = toTable(e); if (p && model.moveTo(t.id, p.x, p.z)) api.onTapPlace?.(t.id); }
    }
  }
  svgEl.addEventListener("pointerdown", onDown); svgEl.addEventListener("pointermove", onMove);
  svgEl.addEventListener("pointerup", onUp); svgEl.addEventListener("pointercancel", onUp);
  const api = {
    el: svgEl, sync, onDragEnd: null, onTapPlace: null, onFlick: null, onGrab: null, onTurning: null, onTurned: null,
    dispose() { svgEl.removeEventListener("pointerdown", onDown); svgEl.removeEventListener("pointermove", onMove); svgEl.removeEventListener("pointerup", onUp); svgEl.removeEventListener("pointercancel", onUp); svgEl.remove(); nodes.clear(); },
  };
  return api;
}
