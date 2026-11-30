// Thoughts & Feelings Box: the data model (no DOM). Cards and reflections live only in memory unless
// the person presses "Keep on this device". Nothing here interprets a feeling or gives advice.
export const LIMITS = { label: 40, reflection: 600, cards: 40, saved: 30 };
export const FEELINGS = [
  ["Calm", "sage"], ["Happy", "peach"], ["Curious", "cream"], ["Okay", "sage"], ["Tired", "lavender"],
  ["Worried", "sky"], ["Overwhelmed", "rose"], ["Frustrated", "peach"], ["Sad", "slate"], ["Not sure", "cream"],
];
export const CARD_COLORS = [["lavender", "Lavender", "#bdb1d6"], ["sage", "Sage", "#a9bca3"], ["rose", "Rose", "#dcaaa8"], ["cream", "Cream", "#eadfc9"], ["sky", "Soft blue", "#9db6d6"], ["peach", "Peach", "#e8b78f"], ["slate", "Slate", "#8e98a6"]];
export const cardHex = id => (CARD_COLORS.find(c => c[0] === id) || CARD_COLORS[0])[2];
export const cardColorName = id => (CARD_COLORS.find(c => c[0] === id) || CARD_COLORS[0])[1];

const clean = (v, n) => String(v ?? "").replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "").slice(0, n);
export const normalizeLabel = v => clean(v, LIMITS.label).replace(/\s+/g, " ").trim();

export function sanitizeCard(raw) {
  if (!raw || typeof raw !== "object") return null;
  const label = normalizeLabel(raw.label);
  if (!label) return null;
  return {
    id: clean(raw.id, 24) || `c${Math.random().toString(36).slice(2, 8)}`,
    label,
    color: CARD_COLORS.some(c => c[0] === raw.color) ? raw.color : "cream",
    reflection: clean(raw.reflection, LIMITS.reflection),
    createdAt: typeof raw.createdAt === "string" ? raw.createdAt : new Date(0).toISOString(),
  };
}
export function sanitizeSavedCards(list) {
  if (!Array.isArray(list)) return [];
  return list.slice(0, LIMITS.saved).map(sanitizeCard).filter(Boolean);
}

export class BoxModel {
  constructor(savedCards = []) {
    this.cards = sanitizeSavedCards(savedCards).map(c => ({ ...c, saved: true, dirty: false }));
    this.openId = null;       // the card currently taken out for reading
    this.boxOpen = false;
    this.listeners = new Set();
  }
  on(fn) { this.listeners.add(fn); return () => this.listeners.delete(fn); }
  emit(kind, detail) { this.listeners.forEach(fn => fn(kind, detail)); }
  get(id) { return this.cards.find(c => c.id === id) || null; }
  get opened() { return this.get(this.openId); }

  place(label, color, now = new Date()) {
    const l = normalizeLabel(label);
    if (!l || this.cards.length >= LIMITS.cards) return null;
    const card = { id: `c${now.getTime().toString(36)}${Math.random().toString(36).slice(2, 5)}`, label: l, color: CARD_COLORS.some(c => c[0] === color) ? color : "cream", reflection: "", createdAt: now.toISOString(), saved: false, dirty: false };
    this.cards.push(card);
    this.boxOpen = true;
    this.emit("place", card);
    return card;
  }
  takeOut(id) { if (!this.get(id)) return false; this.openId = id; this.boxOpen = true; this.emit("open", this.get(id)); return true; }
  putBack() { const c = this.opened; this.openId = null; this.emit("close", c); return !!c; }
  setBoxOpen(b) { this.boxOpen = !!b; if (!b) this.openId = null; this.emit("lid", this.boxOpen); }
  /** Reflection text stays in memory only; for a saved card it just marks unsaved changes. */
  setReflection(id, text) {
    const c = this.get(id); if (!c) return false;
    c.reflection = clean(text, LIMITS.reflection);
    if (c.saved) c.dirty = true;
    return true;
  }
  /** Mark a card as kept (the caller then persists savedCards()). */
  keep(id) { const c = this.get(id); if (!c) return false; c.saved = true; c.dirty = false; this.emit("keep", c); return true; }
  discard(id) {
    const i = this.cards.findIndex(c => c.id === id); if (i < 0) return null;
    const [gone] = this.cards.splice(i, 1);
    if (this.openId === id) this.openId = null;
    this.emit("discard", gone);
    return gone;
  }
  savedCards() { return this.cards.filter(c => c.saved).map(({ id, label, color, reflection, createdAt }) => ({ id, label, color, reflection, createdAt })); }
  unsavedCount() { return this.cards.filter(c => !c.saved || c.dirty).length; }
}
