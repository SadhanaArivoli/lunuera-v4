// Grounding Garden: the data model. Pure logic with no DOM or three.js, so both the 3D view and the
// 2D view render the same state and the rules below can be tested in Node.

export const BED = { w: 3.2, d: 2.2 };          // sand area in garden units (x right, z toward the viewer)
export const MAX_ITEMS = 60;
export const MAX_SAVED = 12;
export const MAX_UNDO = 30;
export const ROTATE_STEP = 15;

export const PALETTES = {
  stone: [["slate", "Slate", "#9aa3b2"], ["sage", "Sage", "#a9bca3"], ["rose", "Rose", "#d8b4b2"], ["cream", "Cream", "#eadfc9"], ["lavender", "Lavender", "#bdb1d6"], ["charcoal", "Charcoal", "#6f7683"]],
  leaf: [["fresh", "Fresh green", "#86a47c"], ["sage", "Soft sage", "#a3b99b"], ["deep", "Deep green", "#648262"], ["teal", "Blue-green", "#78a39a"], ["olive", "Olive", "#9aa56a"]],
  pot: [["clay", "Clay", "#cc8f70"], ["cream", "Cream", "#eadfc9"], ["lavender", "Lavender", "#bdb1d6"], ["sage", "Sage", "#a9bca3"], ["pink", "Pink", "#dcaaa8"]],
  bloom: [["pink", "Pink", "#dcaaa8"], ["lavender", "Lavender", "#bdb1d6"], ["cream", "Cream", "#f1e6cf"], ["peach", "Peach", "#e8b78f"], ["blue", "Soft blue", "#9db6d6"]],
  cap: [["rose", "Rose", "#cf8f90"], ["lavender", "Lavender", "#a897cc"], ["cream", "Cream", "#eadfc9"], ["clay", "Clay", "#cc8f70"], ["sage", "Sage", "#a3b99b"]],
  roof: [["lavender", "Lavender", "#8f80b4"], ["sage", "Sage", "#7a9772"], ["rose", "Rose", "#c4807e"], ["slate", "Slate", "#6f7683"], ["wood", "Wood", "#b88b5e"]],
  wood: [["light", "Light wood", "#e2c79f"], ["warm", "Warm wood", "#c99c6e"], ["grey", "Driftwood", "#b9b2a4"], ["lilac", "Lilac wash", "#cfc4e2"], ["sage", "Sage wash", "#bfd0b6"]],
};
export const FINISHES = [["matte", "Matte", 0.92], ["soft", "Soft sheen", 0.6], ["polished", "Polished", 0.24]];

// Colours for materials a person cannot choose (they keep a calm default).
export const DEFAULT_TINTS = { Tint_Leaf: "#86a47c", Tint_Stone: "#9aa3b2", Tint_Pot: "#cc8f70", Tint_Bloom: "#dcaaa8", Tint_Cap: "#cf8f90", Tint_Roof: "#8f80b4", Tint_Wood: "#e2c79f" };

const stone = (name, node, r, size = 1) => ({ name, node, r, size, tint: "Tint_Stone", palette: "stone", finish: true, group: "Stones" });
export const TYPES = {
  stoneRound: stone("Round stone", "Garden_StoneRound", 0.28),
  stoneFlat: stone("Flat stone", "Garden_StoneFlat", 0.34),
  stoneTall: stone("Standing stone", "Garden_StoneTall", 0.17),
  pebbles: stone("Pebbles", "Garden_Pebbles", 0.22),
  path: { name: "Stepping path", node: "Garden_Path", r: 0.55, tint: "Tint_Stone", palette: "stone", finish: true, group: "Paths & water" },
  pond: { name: "Little pond", node: "Garden_Pond", r: 0.6, tint: "Tint_Stone", palette: "stone", finish: true, group: "Paths & water" },
  bridge: { name: "Small bridge", node: "Garden_Bridge", r: 0.55, tint: "Tint_Wood", palette: "wood", group: "Paths & water" },
  succulent: { name: "Succulent", node: "Garden_Succulent", r: 0.2, tint: "Tint_Pot", palette: "pot", group: "Plants" },
  fern: { name: "Fern", node: "Garden_Fern", r: 0.3, tint: "Tint_Leaf", palette: "leaf", group: "Plants" },
  flower: { name: "Flower", node: "Garden_Flower", r: 0.22, tint: "Tint_Bloom", palette: "bloom", group: "Plants" },
  moss: { name: "Moss mound", node: "Garden_Moss", r: 0.3, tint: "Tint_Leaf", palette: "leaf", group: "Plants" },
  mushroom: { name: "Mushroom", node: "Garden_Mushroom", r: 0.22, tint: "Tint_Cap", palette: "cap", group: "Little extras" },
  lantern: { name: "Lantern", node: "Garden_Lantern", r: 0.15, tint: "Tint_Roof", palette: "roof", group: "Little extras" },
};
// Pieces are drawn a little larger than modelled so the bed feels full and every piece is easy to grab.
export const PIECE_SCALE = 1.35;
for (const t of Object.values(TYPES)) t.r = Math.round(t.r * PIECE_SCALE * 1000) / 1000;
export const TYPE_ORDER = Object.keys(TYPES);
/** Own-property check: stored data like {"type":"__proto__"} or "constructor" must not pass as a piece type. */
export const isType = t => typeof t === "string" && Object.hasOwn(TYPES, t);
export const GROUPS = ["Stones", "Plants", "Paths & water", "Little extras"];

export function defaultColor(type) { return PALETTES[TYPES[type].palette][0][0]; }
export function colorHex(type, colorId) {
  const t = TYPES[type];
  const found = PALETTES[t.palette].find(c => c[0] === colorId) || PALETTES[t.palette][0];
  return found[2];
}
export function colorName(type, colorId) {
  const t = TYPES[type];
  return (PALETTES[t.palette].find(c => c[0] === colorId) || PALETTES[t.palette][0])[1];
}
export function finishRoughness(id) { return (FINISHES.find(f => f[0] === id) || FINISHES[1])[2]; }

export function bounds(type) {
  const m = Math.min(0.14, TYPES[type].r * 0.5);
  return { x: BED.w / 2 - m, z: BED.d / 2 - m };
}
export function clampToBed(type, x, z) {
  const b = bounds(type);
  return { x: Math.min(b.x, Math.max(-b.x, Number.isFinite(x) ? x : 0)), z: Math.min(b.z, Math.max(-b.z, Number.isFinite(z) ? z : 0)) };
}
const round2 = v => Math.round(v * 100) / 100;
export const normDeg = d => ((Math.round(d) % 360) + 360) % 360;

export function describePosition(x, z) {
  const v = z < -BED.d * 0.17 ? "back" : z > BED.d * 0.17 ? "front" : "";
  const hz = x < -BED.w * 0.17 ? "left" : x > BED.w * 0.17 ? "right" : "";
  if (!v && !hz) return "in the middle";
  return `toward the ${[v, hz].filter(Boolean).join(" ")}`;
}

export function starterItems() {
  return [
    { type: "stoneRound", x: -0.85, z: 0.35, rot: 20, color: "slate", finish: "soft" },
    { type: "pebbles", x: -0.3, z: 0.62, rot: 0, color: "cream", finish: "matte" },
    { type: "fern", x: 0.95, z: -0.45, rot: 40, color: "fresh", finish: "soft" },
    { type: "flower", x: 0.5, z: 0.2, rot: 0, color: "pink", finish: "soft" },
  ];
}

export function sanitizeItem(raw) {
  if (!raw || typeof raw !== "object" || !isType(raw.type)) return null;
  const t = TYPES[raw.type];
  const pos = clampToBed(raw.type, Number(raw.x), Number(raw.z));
  const color = PALETTES[t.palette].some(c => c[0] === raw.color) ? raw.color : defaultColor(raw.type);
  const finish = FINISHES.some(f => f[0] === raw.finish) ? raw.finish : "soft";
  return { type: raw.type, x: round2(pos.x), z: round2(pos.z), rot: normDeg(Number(raw.rot) || 0), color, finish };
}
export function deserialize(list) {
  if (!Array.isArray(list)) return [];
  return list.slice(0, MAX_ITEMS).map(sanitizeItem).filter(Boolean);
}
export function serializeItems(items) {
  return items.map(({ type, x, z, rot, color, finish }) => ({ type, x: round2(x), z: round2(z), rot: normDeg(rot), color, finish }));
}

/** Saved arrangements are a plain list: [{id, name, savedAt, items}] (only ever written on an explicit save). */
export function sanitizeSaved(list) {
  if (!Array.isArray(list)) return [];
  return list.filter(s => s && typeof s.id === "string").slice(0, MAX_SAVED).map(s => ({
    id: s.id.slice(0, 24),
    name: String(s.name || "My garden").slice(0, 40),
    savedAt: typeof s.savedAt === "string" ? s.savedAt : new Date(0).toISOString(),
    items: deserialize(s.items),
  }));
}
export function addSaved(list, name, items, now = new Date(), id = `g${now.getTime().toString(36)}${Math.random().toString(36).slice(2, 5)}`) {
  const entry = { id, name: (String(name || "").trim() || `Garden ${list.length + 1}`).slice(0, 40), savedAt: now.toISOString(), items: serializeItems(items) };
  return [entry, ...list].slice(0, MAX_SAVED);
}
export function removeSaved(list, id) { return list.filter(s => s.id !== id); }

export class Garden {
  constructor(items = starterItems()) {
    this.items = [];
    this.nextId = 1;
    this.selectedId = null;
    this.undoStack = [];
    this.listeners = new Set();
    this.load(items, { silent: true });
  }
  on(fn) { this.listeners.add(fn); return () => this.listeners.delete(fn); }
  emit(kind, detail) { this.listeners.forEach(fn => fn(kind, detail)); }
  get(id) { return this.items.find(i => i.id === id) || null; }
  get selected() { return this.get(this.selectedId); }

  snapshot() { return JSON.stringify({ items: this.items, nextId: this.nextId, selectedId: this.selectedId }); }
  pushUndo() { this.undoStack.push(this.snapshot()); if (this.undoStack.length > MAX_UNDO) this.undoStack.shift(); }
  undo() {
    const s = this.undoStack.pop();
    if (!s) return false;
    const d = JSON.parse(s);
    this.items = d.items; this.nextId = d.nextId; this.selectedId = d.selectedId;
    this.emit("restore");
    return true;
  }
  canUndo() { return this.undoStack.length > 0; }

  load(list, { silent = false, undoable = false } = {}) {
    if (undoable) this.pushUndo();
    this.items = deserialize(list).map(i => ({ ...i, id: this.nextId++ }));
    this.selectedId = null;
    if (!silent) this.emit("restore");
  }
  reset() { this.load(starterItems(), { undoable: true }); }
  clear() { this.load([], { undoable: true }); }

  /** Pick a spot that is not on top of something else, spiralling out from the middle. */
  freeSpot(type) {
    const r = TYPES[type].r;
    for (let k = 0; k < 80; k++) {
      const ang = k * 2.4, rad = 0.12 * Math.sqrt(k) * 1.4;
      const p = clampToBed(type, Math.cos(ang) * rad * 1.3, Math.sin(ang) * rad);
      if (this.items.every(o => Math.hypot(o.x - p.x, o.z - p.z) >= (r + TYPES[o.type].r) * 0.85)) return p;
    }
    return { x: 0, z: 0 };
  }
  add(type) {
    if (!isType(type) || this.items.length >= MAX_ITEMS) return null;
    this.pushUndo();
    const p = this.freeSpot(type);
    const item = { id: this.nextId++, type, x: round2(p.x), z: round2(p.z), rot: 0, color: defaultColor(type), finish: "soft" };
    this.items.push(item);
    this.selectedId = item.id;
    this.emit("add", item);
    return item;
  }
  select(id) { this.selectedId = this.get(id) ? id : null; this.emit("select", this.selected); }
  /** Move to an absolute position. `commit` false while dragging so a whole drag is one undo step. */
  moveTo(id, x, z, { commit = true } = {}) {
    const it = this.get(id); if (!it) return false;
    const p = clampToBed(it.type, x, z);
    if (round2(p.x) === it.x && round2(p.z) === it.z) return false;
    if (commit) this.pushUndo();
    it.x = round2(p.x); it.z = round2(p.z);
    this.emit("move", it);
    return true;
  }
  nudge(id, dx, dz) { const it = this.get(id); return it ? this.moveTo(id, it.x + dx, it.z + dz) : false; }
  rotate(id, deg) {
    const it = this.get(id); if (!it) return false;
    this.pushUndo(); it.rot = normDeg(it.rot + deg); this.emit("rotate", it); return true;
  }
  setColor(id, color) {
    const it = this.get(id); if (!it || !PALETTES[TYPES[it.type].palette].some(c => c[0] === color)) return false;
    this.pushUndo(); it.color = color; this.emit("style", it); return true;
  }
  setFinish(id, finish) {
    const it = this.get(id); if (!it || !FINISHES.some(f => f[0] === finish)) return false;
    this.pushUndo(); it.finish = finish; this.emit("style", it); return true;
  }
  remove(id) {
    const i = this.items.findIndex(o => o.id === id); if (i < 0) return false;
    this.pushUndo();
    const [gone] = this.items.splice(i, 1);
    if (this.selectedId === id) this.selectedId = this.items[Math.min(i, this.items.length - 1)]?.id ?? null;
    this.emit("remove", gone);
    return true;
  }
  /** Items numbered per type, e.g. "Round stone 2", for lists and announcements. */
  label(item) {
    const same = this.items.filter(o => o.type === item.type);
    const n = same.length > 1 ? ` ${same.indexOf(item) + 1}` : "";
    return `${TYPES[item.type].name}${n}`;
  }
  describe(item) { return `${this.label(item)}, ${colorName(item.type, item.color).toLowerCase()}, ${describePosition(item.x, item.z)}`; }
  serialize() { return serializeItems(this.items); }
}

export const PROMPTS = [
  "Look at the garden for a moment. Is there a colour in it that you like?",
  "Find a shape you can see: round, flat, tall or tiny. You don't need to do anything with it.",
  "Name one thing you can see around you right now, outside this screen.",
  "Notice what is under your feet or beneath you, and how it feels to be held up by it.",
  "Pick any object in the garden and see where it might like to sit. Or leave it exactly where it is.",
  "If you like, notice one sound near you. If it isn't a good moment for that, skip this one.",
  "Is there anything in the garden that looks steady? You can rest your attention there.",
];
