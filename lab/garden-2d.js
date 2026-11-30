// Grounding Garden: the simple top-down view. Same model, same controls, no WebGL needed.
import { TYPES, BED, colorHex } from "./garden-model.js";
import { GARDEN_GLYPHS } from "./glyphs.js";

const U = 100;   // SVG units per garden unit

export function createGarden2D({ garden, host }) {
  const ns = "http://www.w3.org/2000/svg";
  const pad = 22;
  const vb = { x: -(BED.w / 2) * U - pad, y: -(BED.d / 2) * U - pad, w: BED.w * U + pad * 2, h: BED.d * U + pad * 2 };
  const svgEl = document.createElementNS(ns, "svg");
  svgEl.setAttribute("viewBox", `${vb.x} ${vb.y} ${vb.w} ${vb.h}`);
  svgEl.setAttribute("class", "lab-board");
  svgEl.setAttribute("role", "group");
  svgEl.setAttribute("tabindex", "0");
  svgEl.setAttribute("aria-label", "Garden, seen from above. Use the arrow keys to move the chosen piece, R to turn it, N for the next piece.");
  svgEl.innerHTML = `
    <defs>
      <pattern id="labSand" width="22" height="9" patternUnits="userSpaceOnUse"><path d="M0 4.5 Q5.5 1.5 11 4.5 T22 4.5" fill="none" stroke="#d6c4a3" stroke-width="1.1" opacity=".55"/></pattern>
    </defs>
    <rect x="${-(BED.w / 2) * U - 14}" y="${-(BED.d / 2) * U - 14}" width="${BED.w * U + 28}" height="${BED.d * U + 28}" rx="16" fill="#cf9f70"/>
    <rect x="${-(BED.w / 2) * U - 6}" y="${-(BED.d / 2) * U - 6}" width="${BED.w * U + 12}" height="${BED.d * U + 12}" rx="11" fill="#dbb283"/>
    <rect x="${-(BED.w / 2) * U}" y="${-(BED.d / 2) * U}" width="${BED.w * U}" height="${BED.d * U}" rx="8" fill="#eadcc2"/>
    <rect x="${-(BED.w / 2) * U}" y="${-(BED.d / 2) * U}" width="${BED.w * U}" height="${BED.d * U}" rx="8" fill="url(#labSand)"/>
    <g class="lab-items"></g>
    <ellipse class="lab-sel" rx="10" ry="10" fill="none" stroke="#7b68a8" stroke-width="3" stroke-dasharray="7 5" visibility="hidden"/>`;
  host.append(svgEl);
  const layer = svgEl.querySelector(".lab-items");
  const sel = svgEl.querySelector(".lab-sel");
  const nodes = new Map();
  let dragging = null, tapStart = null, hoverEl = null;

  function toGarden(e) {
    const pt = svgEl.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY;
    const m = svgEl.getScreenCTM();
    if (!m) return null;
    const p = pt.matrixTransform(m.inverse());
    return { x: p.x / U, z: p.y / U };
  }
  function glyphMarkup(item) {
    return GARDEN_GLYPHS[item.type](colorHex(item.type, item.color));
  }
  function sync() {
    const live = new Set(garden.items.map(i => i.id));
    for (const [id, el] of nodes) if (!live.has(id)) { el.remove(); nodes.delete(id); }
    for (const item of garden.items) {
      let el = nodes.get(item.id);
      const style = `${item.color}`;
      if (!el) {
        el = document.createElementNS(ns, "g");
        el.setAttribute("class", "lab-item");
        el.dataset.id = item.id;
        el.innerHTML = `<g class="lab-item-art"></g>`;
        layer.append(el); nodes.set(item.id, el);
      }
      if (el.dataset.style !== style) {
        el.dataset.style = style;
        el.querySelector(".lab-item-art").innerHTML = glyphMarkup(item);
      }
      const s = (TYPES[item.type].r * 2 * U) / 62;
      el.querySelector(".lab-item-art").setAttribute("transform", `scale(${s.toFixed(3)})`);
      el.setAttribute("transform", `translate(${(item.x * U).toFixed(1)} ${(item.z * U).toFixed(1)}) rotate(${item.rot})`);
      el.classList.toggle("is-selected", item.id === garden.selectedId);
    }
    // keep paint order stable: later items on top; selected stays in place so drags don't reorder
    const s = garden.selected;
    if (s) {
      const r = TYPES[s.type].r * U * 1.15 + 8;
      sel.setAttribute("rx", r); sel.setAttribute("ry", r);
      sel.setAttribute("cx", s.x * U); sel.setAttribute("cy", s.z * U);
      sel.setAttribute("visibility", "visible");
    } else sel.setAttribute("visibility", "hidden");
  }

  function itemFromTarget(t) {
    const g = t.closest?.(".lab-item");
    return g ? Number(g.dataset.id) : null;
  }
  function onDown(e) {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    svgEl.focus({ preventScroll: true });
    const id = itemFromTarget(e.target);
    const p = toGarden(e);
    if (id != null && p) {
      garden.select(id);
      const it = garden.get(id);
      dragging = { id, dx: it.x - p.x, dz: it.z - p.z, moved: false, pointerId: e.pointerId };
      try { svgEl.setPointerCapture(e.pointerId); } catch {}
      svgEl.classList.add("is-grabbing");
    } else if (garden.selected) {
      tapStart = { x: e.clientX, y: e.clientY, id: garden.selectedId };
    }
  }
  function onMove(e) {
    if (dragging && e.pointerId === dragging.pointerId) {
      const p = toGarden(e); if (!p) return;
      const it = garden.get(dragging.id); if (!it) return;
      const nx = p.x + dragging.dx, nz = p.z + dragging.dz;
      if (!dragging.moved && Math.hypot(nx - it.x, nz - it.z) > 0.01) { garden.pushUndo(); dragging.moved = true; }
      if (dragging.moved) garden.moveTo(dragging.id, nx, nz, { commit: false });
    }
  }
  function onUp(e) {
    if (dragging && e.pointerId === dragging.pointerId) {
      const d = dragging; dragging = null;
      svgEl.classList.remove("is-grabbing");
      try { svgEl.releasePointerCapture(e.pointerId); } catch {}
      api.onDragEnd?.(d.id, d.moved);
      return;
    }
    if (tapStart) {
      const t = tapStart; tapStart = null;
      if (Math.hypot(e.clientX - t.x, e.clientY - t.y) < 8 && t.id === garden.selectedId) {
        const p = toGarden(e);
        if (p && garden.moveTo(t.id, p.x, p.z)) api.onTapPlace?.(t.id);
      }
    }
  }
  svgEl.addEventListener("pointerdown", onDown);
  svgEl.addEventListener("pointermove", onMove);
  svgEl.addEventListener("pointerup", onUp);
  svgEl.addEventListener("pointercancel", onUp);

  const api = {
    el: svgEl, sync, onDragEnd: null, onTapPlace: null,
    dispose() {
      svgEl.removeEventListener("pointerdown", onDown);
      svgEl.removeEventListener("pointermove", onMove);
      svgEl.removeEventListener("pointerup", onUp);
      svgEl.removeEventListener("pointercancel", onUp);
      svgEl.remove(); nodes.clear();
    },
  };
  return api;
}
