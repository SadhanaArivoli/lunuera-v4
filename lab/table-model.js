// Sensory Table: the data model (no DOM, no three.js). Six objects on a felt mat with a six-cup tray.
// Nothing here is persisted; "Reset" returns to the start. Positions are in table units
// (x right, z toward the viewer).
export const MAT = { w: 3.3, d: 2.0 };
export const TRAY = { x: 0, z: -0.42 };
export const TABLE_Y = 0.03, CUP_Y = 0.092;
export const TURN_STEP = 15, TILT_STEP = 15, TILT_MAX = 45;

export const KINDS = {
  stoneA: { name: "Smooth stone", node: "Sens_StoneA", r: 0.2, tint: "*", glyph: "stoneA" },
  stoneB: { name: "Flat pebble", node: "Sens_StoneB", r: 0.26, tint: "*", glyph: "stoneB" },
  star: { name: "Soft star", node: "Sens_Star", r: 0.27, tint: "Tint_Soft", glyph: "star", anim: "sway" },
  spinner: { name: "Spinner", node: "Sens_Spinner", r: 0.27, tint: "Tint_Smooth", glyph: "spinner", anim: "spin" },
  ring: { name: "Chunky ring", node: "Sens_Ring", r: 0.21, tint: "Tint_Smooth", glyph: "ring", anim: "turn" },
  cube: { name: "Soft cube", node: "Sens_Cube", r: 0.17, tint: "Tint_Soft", glyph: "cube", anim: "tumble" },
};
KINDS.stoneA.anim = "rock"; KINDS.stoneB.anim = "rock";
export const ANIM_WORDS = { spin: "spin slowly", sway: "sway gently", turn: "turn slowly", tumble: "tip gently back and forth", rock: "rock a little" };
export const KIND_ORDER = ["stoneA", "stoneB", "star", "spinner", "ring", "cube"];
export const COLORS = [["lavender", "Lavender", "#bdb1d6"], ["sage", "Sage", "#a9bca3"], ["rose", "Rose", "#dcaaa8"], ["cream", "Cream", "#eadfc9"], ["sky", "Soft blue", "#9db6d6"], ["peach", "Peach", "#e8b78f"], ["slate", "Slate", "#8e98a6"]];
export const colorHex = id => (COLORS.find(c => c[0] === id) || COLORS[0])[2];
export const colorName = id => (COLORS.find(c => c[0] === id) || COLORS[0])[1];

export const SLOT_POS = Array.from({ length: 6 }, (_, i) => ({ x: TRAY.x + ((i % 3) - 1) * 0.58, z: TRAY.z + (i < 3 ? -0.26 : 0.26) }));
export const SNAP = 0.3;

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const r2 = v => Math.round(v * 100) / 100;
export const normDeg = d => ((Math.round(d) % 360) + 360) % 360;
export const clampPos = (x, z) => ({ x: clamp(Number.isFinite(x) ? x : 0, -(MAT.w / 2 - 0.2), MAT.w / 2 - 0.2), z: clamp(Number.isFinite(z) ? z : 0, -(MAT.d / 2 - 0.2), MAT.d / 2 - 0.2) });

export function startItems() {
  return [
    { kind: "stoneA", x: -1.15, z: 0.55, rot: 0, tilt: 0, color: "lavender" },
    { kind: "stoneB", x: -0.45, z: 0.68, rot: 20, tilt: 0, color: "sage" },
    { kind: "star", x: 0.15, z: 0.55, rot: 15, tilt: 0, color: "rose" },
    { kind: "spinner", x: 0.85, z: 0.58, rot: 0, tilt: 0, color: "lavender" },
    { kind: "ring", x: 1.3, z: 0.1, rot: 0, tilt: 0, color: "sage" },
    { kind: "cube", x: -1.3, z: 0.05, rot: 0, tilt: 0, color: "cream" },
  ];
}

export class TableModel {
  constructor() { this.listeners = new Set(); this.reset({ silent: true }); }
  on(fn) { this.listeners.add(fn); return () => this.listeners.delete(fn); }
  emit(kind, detail) { this.listeners.forEach(fn => fn(kind, detail)); }
  reset({ silent = false } = {}) {
    this.items = startItems().map((it, i) => ({ id: i + 1, slot: null, animate: false, ...it }));
    this.selectedId = null;
    if (!silent) this.emit("restore");
  }
  get(id) { return this.items.find(i => i.id === id) || null; }
  get selected() { return this.get(this.selectedId); }
  select(id) { this.selectedId = this.get(id) ? id : null; this.emit("select", this.selected); }
  occupant(slot) { return this.items.find(i => i.slot === slot) || null; }
  label(it) { return KINDS[it.kind].name; }
  where(it) { return it.slot != null ? `in tray cup ${it.slot + 1}` : "on the table"; }
  describe(it) { return `${this.label(it)}, ${colorName(it.color).toLowerCase()}, ${this.where(it)}`; }

  /** Free movement. A drop near a free cup snaps into it (commit = true). */
  moveTo(id, x, z, { commit = true } = {}) {
    const it = this.get(id); if (!it) return false;
    const p = clampPos(x, z);
    it.x = r2(p.x); it.z = r2(p.z);
    if (commit) this.snap(it); else it.slot = null;
    this.emit("move", it);
    return true;
  }
  snap(it) {
    it.slot = null;
    let best = null, bd = SNAP;
    SLOT_POS.forEach((s, i) => {
      const occ = this.occupant(i);
      const d = Math.hypot(s.x - it.x, s.z - it.z);
      if ((!occ || occ === it) && d < bd) { bd = d; best = i; }
    });
    if (best != null) { it.slot = best; it.x = r2(SLOT_POS[best].x); it.z = r2(SLOT_POS[best].z); }
  }
  nudge(id, dx, dz) { const it = this.get(id); return it ? this.moveTo(id, it.x + dx, it.z + dz) : false; }
  /** slot: null = back on the table; 0..5 = a tray cup. Returns false if the cup is taken. */
  place(id, slot) {
    const it = this.get(id); if (!it) return false;
    if (slot == null) {
      if (it.slot == null) return true;
      const s = SLOT_POS[it.slot];
      it.slot = null; it.z = r2(clampPos(s.x, TRAY.z + 0.95).z); it.x = r2(s.x);
    } else {
      const occ = this.occupant(slot);
      if (occ && occ !== it) return false;
      it.slot = slot; it.x = r2(SLOT_POS[slot].x); it.z = r2(SLOT_POS[slot].z);
    }
    this.emit("move", it); return true;
  }
  turn(id, deg) { const it = this.get(id); if (!it) return false; it.rot = normDeg(it.rot + deg); this.emit("turn", it); return true; }
  tipBy(id, deg) { const it = this.get(id); if (!it) return false; it.tilt = clamp(it.tilt + deg, -TILT_MAX, TILT_MAX); this.emit("turn", it); return true; }
  setColor(id, color) { const it = this.get(id); if (!it || !COLORS.some(c => c[0] === color)) return false; it.color = color; this.emit("style", it); return true; }
  setAnimate(id, on) { const it = this.get(id); if (!it) return false; it.animate = !!on; this.emit("animate", it); return true; }
  stopAll() { const any = this.items.some(i => i.animate); this.items.forEach(i => { i.animate = false; }); if (any) this.emit("animate"); return any; }
  anyAnimating() { return this.items.some(i => i.animate); }
}

/** Visual-only animation offsets for an item at time t (seconds). Used by both views. */
export function animOffsets(kind, t) {
  switch (KINDS[kind].anim) {
    case "spin": return { yaw: t * 55, roll: 0, bob: 0 };
    case "turn": return { yaw: t * 22, roll: 0, bob: 0 };
    case "sway": return { yaw: 0, roll: Math.sin(t * 1.4) * 6, bob: Math.sin(t * 1.4) * 0.008 };
    case "tumble": return { yaw: 0, roll: Math.sin(t * 1.1) * 7, bob: 0 };
    case "rock": return { yaw: 0, roll: Math.sin(t * 1.0) * 4, bob: 0 };
    default: return { yaw: 0, roll: 0, bob: 0 };
  }
}
