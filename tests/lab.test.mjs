import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import test from "node:test";

const G = await import("../lab/garden-model.js");
const T = await import("../lab/table-model.js");
const B = await import("../lab/breathing-model.js");
const X = await import("../lab/box-model.js");

// ---------------------------------------------------------------- Grounding Garden model
test("garden: starter arrangement is valid and inside the bed", () => {
  const g = new G.Garden();
  assert.ok(g.items.length > 0 && g.items.length <= G.MAX_ITEMS);
  for (const it of g.items) {
    const b = G.bounds(it.type);
    assert.ok(Math.abs(it.x) <= b.x && Math.abs(it.z) <= b.z, `${it.type} outside bed`);
  }
});

test("garden: add places a new piece on free ground and selects it", () => {
  const g = new G.Garden([]);
  const a = g.add("stoneRound"), b = g.add("stoneRound");
  assert.equal(g.selectedId, b.id);
  assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > 0.2, "pieces should not stack exactly");
  assert.equal(g.add("notAThing"), null);
});

test("garden: moves are clamped to the bed and rotation wraps", () => {
  const g = new G.Garden([]);
  const it = g.add("fern");
  g.moveTo(it.id, 99, -99);
  const b = G.bounds("fern");
  assert.equal(it.x, Math.round(b.x * 100) / 100);
  assert.equal(it.z, -Math.round(b.z * 100) / 100);
  g.rotate(it.id, -30);
  assert.equal(it.rot, 330);
  g.rotate(it.id, 60);
  assert.equal(it.rot, 30);
  assert.equal(g.moveTo(it.id, NaN, NaN), true); // NaN is treated as 0, never stored
  assert.ok(Number.isFinite(it.x) && Number.isFinite(it.z));
});

test("garden: colour and finish only accept real options", () => {
  const g = new G.Garden([]);
  const it = g.add("flower");
  assert.equal(g.setColor(it.id, "not-a-colour"), false);
  assert.equal(g.setColor(it.id, "lavender"), true);
  assert.equal(it.color, "lavender");
  assert.equal(g.setFinish(it.id, "sparkly"), false);
});

test("garden: undo, reset and clear are all undoable, and a drag is one undo step", () => {
  const g = new G.Garden();
  const n = g.items.length;
  g.clear();
  assert.equal(g.items.length, 0);
  assert.ok(g.undo());
  assert.equal(g.items.length, n);
  g.reset();
  assert.ok(g.undo());
  const it = g.items[0];
  const x0 = it.x;
  g.pushUndo();                                    // what the views do once when a drag really starts
  g.moveTo(it.id, x0 + 0.2, it.z, { commit: false });
  g.moveTo(it.id, x0 + 0.4, it.z, { commit: false });
  assert.notEqual(g.get(it.id).x, x0);
  assert.ok(g.undo());
  assert.equal(g.get(it.id).x, x0);
});

test("garden: removing the chosen piece moves the selection on", () => {
  const g = new G.Garden([]);
  const a = g.add("moss"), b = g.add("lantern");
  g.remove(b.id);
  assert.equal(g.items.length, 1);
  assert.equal(g.selectedId, a.id);
  g.remove(a.id);
  assert.equal(g.selectedId, null);
});

test("garden: saved data from storage is sanitised (bad types, numbers, sizes, prototype keys)", () => {
  const hostile = JSON.parse(`[
    {"type":"__proto__","x":0,"z":0},
    {"type":"constructor","x":0,"z":0},
    {"type":"fern","x":"abc","z":1e99,"rot":"NaN","color":"<img onerror=1>","finish":{"a":1}},
    null, 5, "x", {"type":"pond","x":0.5,"z":0.5,"rot":725,"color":"slate","finish":"matte"}
  ]`);
  const clean = G.deserialize(hostile);
  assert.equal(clean.length, 2);
  assert.equal(clean[0].type, "fern");
  assert.equal(clean[0].color, G.defaultColor("fern"));
  assert.equal(clean[0].finish, "soft");
  assert.ok(Number.isFinite(clean[0].x) && Number.isFinite(clean[0].z));
  assert.equal(clean[1].rot, 5);
  assert.equal(G.deserialize("nope").length, 0);
  assert.equal(G.deserialize(Array.from({ length: 500 }, () => ({ type: "moss", x: 0, z: 0 }))).length, G.MAX_ITEMS);
});

test("garden: saving an arrangement is a pure, capped, name-trimmed list operation", () => {
  let list = [];
  for (let i = 0; i < G.MAX_SAVED + 5; i++) list = G.addSaved(list, `  Garden ${i}  `, G.starterItems(), new Date(2026, 0, 1 + i));
  assert.equal(list.length, G.MAX_SAVED);
  assert.equal(list[0].name, `Garden ${G.MAX_SAVED + 4}`);
  assert.equal(G.addSaved([], "x".repeat(200), []).at(0).name.length, 40);
  assert.ok(G.addSaved([], "   ", []).at(0).name.length > 0);
  assert.equal(G.removeSaved(list, list[0].id).length, G.MAX_SAVED - 1);
  const reloaded = G.sanitizeSaved(JSON.parse(JSON.stringify(list)));
  assert.equal(reloaded.length, G.MAX_SAVED);
  assert.deepEqual(reloaded[0].items, list[0].items);
});

test("garden: every piece type has what the 3D and 2D views need", async () => {
  const glyphs = await import("../lab/glyphs.js");
  for (const [id, t] of Object.entries(G.TYPES)) {
    assert.ok(t.node.startsWith("Garden_"), id);
    assert.ok(G.PALETTES[t.palette]?.length >= 3, `${id} palette`);
    assert.ok(t.r > 0.1 && t.r < 1);
    assert.equal(typeof glyphs.GARDEN_GLYPHS[id], "function", `${id} glyph`);
    assert.match(glyphs.GARDEN_GLYPHS[id](G.colorHex(id, G.defaultColor(id))), /<(ellipse|circle|rect|path|polygon)/);
  }
  assert.equal(G.PROMPTS.length >= 5, true);
});

// ---------------------------------------------------------------- Sensory Table model
test("table: dropping near a free cup snaps in; a taken cup does not", () => {
  const m = new T.TableModel();
  const [a, b] = m.items;
  const s = T.SLOT_POS[0];
  m.moveTo(a.id, s.x + 0.05, s.z - 0.05);
  assert.equal(a.slot, 0);
  m.moveTo(b.id, s.x, s.z);
  assert.equal(b.slot, null, "cup 0 is occupied, so b stays on the table");
  assert.equal(m.place(b.id, 0), false);
  assert.equal(m.place(b.id, 1), true);
  assert.equal(b.slot, 1);
  assert.equal(m.place(a.id, null), true);
  assert.equal(a.slot, null);
});

test("table: dragging (uncommitted) never snaps; positions stay on the mat", () => {
  const m = new T.TableModel();
  const it = m.items[0];
  m.moveTo(it.id, 50, 50, { commit: false });
  assert.ok(Math.abs(it.x) <= T.MAT.w / 2 && Math.abs(it.z) <= T.MAT.d / 2);
  assert.equal(it.slot, null);
});

test("table: turning wraps, tipping is limited, colours are validated", () => {
  const m = new T.TableModel();
  const it = m.items[2];
  m.turn(it.id, -(it.rot + 15));            // from wherever it is to just before zero
  assert.equal(it.rot, 345);
  m.turn(it.id, 30);
  assert.equal(it.rot, 15);
  for (let i = 0; i < 20; i++) m.tipBy(it.id, 15);
  assert.equal(it.tilt, T.TILT_MAX);
  assert.equal(m.setColor(it.id, "nope"), false);
  assert.equal(m.setColor(it.id, "sage"), true);
});

test("table: movement is off by default, can be stopped all at once, and reset restores the start", () => {
  const m = new T.TableModel();
  assert.equal(m.anyAnimating(), false);
  m.setAnimate(m.items[3].id, true);
  m.setAnimate(m.items[4].id, true);
  assert.equal(m.anyAnimating(), true);
  assert.equal(m.stopAll(), true);
  assert.equal(m.anyAnimating(), false);
  m.moveTo(m.items[0].id, 0, 0);
  m.reset();
  assert.deepEqual(m.items.map(i => i.x), T.startItems().map(i => i.x));
});

test("table: every object has a 2D glyph and an animation description", async () => {
  const glyphs = await import("../lab/glyphs.js");
  for (const [id, k] of Object.entries(T.KINDS)) {
    assert.equal(typeof glyphs.TABLE_GLYPHS[k.glyph], "function", id);
    assert.ok(T.ANIM_WORDS[k.anim], `${id} anim words`);
    const o = T.animOffsets(id, 1.23);
    assert.ok(Number.isFinite(o.yaw) && Number.isFinite(o.roll) && Number.isFinite(o.bob));
  }
});

// ---------------------------------------------------------------- Breathing Orb model
test("breathing: pace stays in a comfortable range", () => {
  assert.equal(B.clampPace(1), B.PACE.min);
  assert.equal(B.clampPace(99), B.PACE.max);
  assert.equal(B.clampPace("abc"), B.PACE.def);
  assert.equal(B.clampPace(4.26), 4.5);
});

test("breathing: only in and out, never a hold, at every moment", () => {
  for (const pace of [3, 4, 6.5, 8]) {
    for (let t = 0; t < pace * 6; t += 0.05) {
      const p = B.phaseAt(t, pace);
      assert.ok(p.phase === "in" || p.phase === "out");
      assert.ok(p.t >= 0 && p.t <= 1);
      const s = B.orbScale(p.phase, p.t);
      assert.ok(s >= B.SCALE.small - 1e-9 && s <= B.SCALE.large + 1e-9);
    }
  }
  assert.equal(B.phaseAt(0, 4).phase, "in");
  assert.equal(B.phaseAt(4.01, 4).phase, "out");
  assert.equal(B.phaseAt(8.01, 4).phase, "in");
});

test("breathing: the orb is smooth (no jumps) and returns to where it started", () => {
  const pace = 4;
  let prev = B.orbScale("in", 0);
  for (let t = 0.01; t < pace * 2; t += 0.01) {
    const p = B.phaseAt(t, pace), s = B.orbScale(p.phase, p.t);
    assert.ok(Math.abs(s - prev) < 0.02, `jump at ${t}`);
    prev = s;
  }
  assert.ok(Math.abs(B.orbScale("out", 1) - B.orbScale("in", 0)) < 1e-9);
});

// ---------------------------------------------------------------- Feelings Box model
test("box: new cards exist only in memory until kept", () => {
  const m = new X.BoxModel([]);
  const c = m.place("  Worried  ", "sky");
  assert.equal(c.label, "Worried");
  assert.equal(c.saved, false);
  assert.deepEqual(m.savedCards(), []);
  assert.equal(m.unsavedCount(), 1);
  m.setReflection(c.id, "private words");
  assert.deepEqual(m.savedCards(), [], "writing a reflection does not save it");
  m.keep(c.id);
  assert.equal(m.savedCards().length, 1);
  assert.equal(m.savedCards()[0].reflection, "private words");
  assert.equal(m.unsavedCount(), 0);
});

test("box: editing a kept card is only 'unsaved changes' until kept again", () => {
  const m = new X.BoxModel([{ id: "a", label: "Calm", color: "sage", reflection: "old" }]);
  assert.equal(m.cards[0].saved, true);
  m.setReflection("a", "new");
  assert.equal(m.cards[0].dirty, true);
  assert.equal(m.savedCards()[0].reflection, "new", "savedCards reflects memory; the station only persists when Keep is pressed");
  m.keep("a");
  assert.equal(m.cards[0].dirty, false);
});

test("box: discard removes the card and closes it if it was open", () => {
  const m = new X.BoxModel([]);
  const c = m.place("Tired", "lavender");
  m.takeOut(c.id);
  assert.equal(m.opened.id, c.id);
  assert.ok(m.discard(c.id));
  assert.equal(m.opened, null);
  assert.equal(m.cards.length, 0);
});

test("box: labels and reflections are length-limited and control characters are removed", () => {
  const m = new X.BoxModel([]);
  const c = m.place("a".repeat(300), "x");
  assert.equal(c.label.length, X.LIMITS.label);
  assert.equal(c.color, "cream");
  m.setReflection(c.id, "line\u0000one\u0007" + "b".repeat(2000));
  assert.ok(!/[\u0000-\u0008]/.test(m.get(c.id).reflection));
  assert.equal(m.get(c.id).reflection.length <= X.LIMITS.reflection, true);
  assert.equal(m.place("   ", "sage"), null, "an empty label is not a card");
  for (let i = 0; i < X.LIMITS.cards + 10; i++) m.place(`c${i}`, "sage");
  assert.equal(m.cards.length, X.LIMITS.cards);
});

test("box: saved cards read from storage are sanitised", () => {
  const cards = X.sanitizeSavedCards([null, 3, { label: "" }, { label: "<b>x</b>", color: "nope", reflection: 12, id: { a: 1 } }, ...Array.from({ length: 200 }, (_, i) => ({ label: `L${i}` }))]);
  assert.equal(cards.length <= X.LIMITS.saved, true);
  assert.equal(cards[0].label, "<b>x</b>");            // kept as text; the UI only ever inserts it as text
  assert.equal(cards[0].color, "cream");
  assert.equal(typeof cards[0].id, "string");
  assert.equal(X.sanitizeSavedCards("junk").length, 0);
});

// ---------------------------------------------------------------- privacy + integration contracts (source level)
const labFiles = (await readdir(new URL("../lab/", import.meta.url))).filter(f => f.endsWith(".js"));
const src = Object.fromEntries(await Promise.all(labFiles.map(async f => [f, await readFile(new URL(`../lab/${f}`, import.meta.url), "utf8")])));
const appSource = await readFile(new URL("../app.js", import.meta.url), "utf8");

test("privacy: the lab never talks to the network and has no debug output", () => {
  for (const [f, s] of Object.entries(src)) {
    assert.ok(!/\bfetch\s*\(/.test(s.replace(/\/\/.*$/gm, "")), `${f} calls fetch`);
    assert.ok(!/XMLHttpRequest|WebSocket|sendBeacon|navigator\.share/.test(s), `${f} uses a network API`);
    assert.ok(!/https?:\/\//.test(s.replace(/\/\/.*$/gm, "").replace(/xmlns="http:\/\/www\.w3\.org\/2000\/svg"/g, "")), `${f} mentions a remote URL`);
    assert.ok(!/console\.log|debugger/.test(s), `${f} has debug output`);
  }
});

test("privacy: only lab-common touches localStorage, under keys the site's export/clear already cover", () => {
  for (const [f, s] of Object.entries(src)) {
    if (f !== "lab-common.js") assert.ok(!/localStorage|sessionStorage|indexedDB/.test(s), `${f} touches browser storage directly`);
  }
  const keys = [...src["lab-common.js"].matchAll(/(gardens|box|prefs):\s*"([^"]+)"/g)].map(m => m[2]);
  assert.equal(keys.length, 3);
  for (const k of keys) assert.ok(k.startsWith("luneura-v4-"), k);
});

test("privacy: written cards never go into markup, textures or other stores", () => {
  const box = src["box.js"], box3d = src["box-3d.js"];
  const pic = box.slice(box.indexOf("function renderPic"), box.indexOf("env.board2dHost.append"));
  assert.ok(/innerHTML/.test(pic) && !/\.label|\.reflection/.test(pic), "the 2D box picture must not build markup from card text");
  assert.equal(box.split("\n").filter(l => /innerHTML/.test(l) && !/pic\.innerHTML/.test(l)).length, 0, "no other innerHTML in the box station");
  assert.ok(!/CanvasTexture|fillText|toDataURL/.test(box3d), "box-3d must not draw text");
  assert.ok(!/keepKnowledge|personal-knowledge|kit-records|kit-items/.test(box), "reflections must not reach My Luneura or the Support Kit");
  assert.match(box, /writeStore\(KEYS\.box/);
  // writes to the box key happen only in the explicit Keep / Discard handlers
  const writes = box.split("\n").filter(l => /persist\(\)/.test(l));
  assert.ok(writes.length >= 2 && writes.every(l => /keep|discard|Keep|wasSaved/.test(l) || /const persist/.test(l)), "persist() called outside Keep/Discard");
});

test("privacy: garden arrangements are written only by the explicit Save button or a delete", () => {
  const g = src["garden.js"];
  const lines = g.split("\n").filter(l => /writeStore\(KEYS\.gardens/.test(l));
  assert.equal(lines.length, 2);
  assert.ok(lines.some(l => /removeSaved/.test(l) || /saved = removeSaved/.test(l)));
  assert.match(g, /Save this arrangement/);
});

test("integration: strategy saving is explicit and reuses the Support Kit / My Luneura schemas", () => {
  const s = src["strategy.js"];
  assert.match(s, /Nothing is saved unless you choose it/);
  assert.ok(!/localStorage/.test(s));
  assert.match(appSource, /const LAB_STRATEGY = \{/);
  assert.match(appSource, /writeJSON\("luneura-v4-kit-items"/);
  assert.match(appSource, /writeJSON\("luneura-v4-kit-records"/);
  assert.match(appSource, /keepKnowledge\(\{ type: "support", sourceId: id/);
  // the lab entry in app.js must not mark anything helpful on its own
  const labBlock = appSource.slice(appSource.indexOf("const LAB_STRATEGY"), appSource.indexOf("function labScene"));
  assert.ok(!/outcome:\s*"(yes|little)"/.test(labBlock), "no default outcome");
});

test("integration: the lab is routed, torn down on navigation, and linked from Support", () => {
  assert.match(appSource, /scrapbook3d: scrapbook3dScene, lab: labScene \}/);
  assert.match(appSource, /if \(labDispose\) \{ labDispose\(\); labDispose = null; \}/);
  assert.match(appSource, /if\(currentRoute==="lab"\)startLab\(\)/);
  assert.match(appSource, /\["lab","Coping Skills Lab"/);
  for (const id of ["lab-garden", "lab-breathing-orb", "lab-sensory-table", "lab-feelings-box"]) assert.ok(appSource.includes(`id: "${id}"`), id);
});

test("integration: the existing scrapbook files and routes are intact", async () => {
  assert.match(appSource, /scrapbook3d: scrapbook3dScene/);
  assert.match(appSource, /function scrapbook3dData\(\)/);
  const book = await readFile(new URL("../scrapbook3d.js", import.meta.url), "utf8");
  assert.match(book, /export function mount\(el, data, options = \{\}\)/);
});

test("accessibility: stations expose labelled, keyboard-reachable surfaces and reduced-motion handling", () => {
  assert.match(src["garden.js"], /setAttribute\("tabindex", "0"\)/);
  assert.match(src["table.js"], /setAttribute\("tabindex", "0"\)/);
  assert.match(src["garden-2d.js"], /setAttribute\("tabindex", "0"\)/);
  for (const f of ["breathing.js", "table.js", "lab-common.js"]) assert.match(src[f], /reduce-motion|motionReduced/, f);
  assert.match(src["box-3d.js"], /reduced\(\)/);
  assert.match(src["breathing.js"], /Nothing starts until you press Start/);
  assert.ok(!/setInterval|\.play\(/.test(src["breathing.js"]), "no fixed timers or autoplay calls");
});
