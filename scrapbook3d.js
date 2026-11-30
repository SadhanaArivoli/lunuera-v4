// My Luneura 3D scrapbook.
// A Blender-modelled notebook (assets/3d/scrapbook-book.glb) rendered with three.js. The
// book itself (cover, leaves, tabs, ribbon, stickers) is 3D; every word the person wrote or
// kept is real HTML, projected onto the open pages with a CSS matrix3d so it stays
// selectable, translatable and readable by assistive tech. Nothing is sent anywhere: three.js
// is vendored locally and only items the person chose to keep are ever passed in.
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

const W = 2.2, H = 3.0, CT = 0.05, LEAF_W = W - 0.09, LEAF_H = H - 0.14;
const PER_PAGE = 3;
const PAGE_PX = { w: 440, h: Math.round(440 * LEAF_H / LEAF_W) };
const LABEL = { cx: W / 2, cz: -0.28, w: 1.3, d: 0.9 };   // cover label plate (book space)
const FLIP_MS = 760, COVER_MS = 950, STAGGER_MS = 85;

const ACCENTS = { terracotta: "#b4543d", seaglass: "#4f7f78", coral: "#c06c61", green: "#587262", ochre: "#a8792c", blue: "#5e768b", plum: "#76566c", ink: "#304f55" };
const BOOKMARKS = { coral: "#bd6757", sage: "#67887c", ochre: "#bc8a39", ink: "#35565a" };
const TAB_COLORS = ["#c98f7a", "#9fb593", "#d2b06a", "#8fa9b8", "#a88aa0", "#c7a28b"];
const PAPERS = { warm: "#fbf2de", plain: "#fcf9f1", lined: "#fbf2de", dots: "#fbf2de", grid: "#fbf2de", cool: "#eef4f1" };
export const OPTIONS = {
  cover: [["linen", "Linen"], ["cloth", "Cloth"], ["paper", "Paper"], ["minimal", "Minimal"], ["dark", "Dark notebook"], ["warm", "Warm journal"]],
  accent: [["terracotta", "Terracotta"], ["seaglass", "Sea glass"], ["coral", "Muted coral"], ["green", "Quiet green"], ["ochre", "Warm ochre"], ["blue", "Dusty blue"], ["plum", "Plum"], ["ink", "Ink"]],
  paper: [["warm", "Warm plain"], ["plain", "Plain"], ["lined", "Lined"], ["dots", "Dot grid"], ["grid", "Subtle grid"], ["cool", "Cool paper"]],
  bookmark: [["coral", "Coral"], ["sage", "Sage"], ["ochre", "Ochre"], ["ink", "Ink"], ["none", "None"]],
  decor: [["botanical", "Pressed leaves"], ["stars", "Stars"], ["hearts", "Hearts"], ["minimal", "None"]],
};

const ease = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const shade = (hex, f) => { const c = new THREE.Color(hex); return f >= 0 ? c.lerp(new THREE.Color("#fff"), f) : c.lerp(new THREE.Color("#000"), -f); };
const h = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

// ---- page model -------------------------------------------------------------------------------
function buildPages(sections) {
  const pages = [];
  sections.forEach((sec, si) => {
    const chunks = [];
    for (let i = 0; i < sec.items.length; i += PER_PAGE) chunks.push(sec.items.slice(i, i + PER_PAGE));
    if (!chunks.length) chunks.push([]);
    chunks.forEach((items, ci) => pages.push({ kind: "section", sec, si, items, continued: ci > 0 }));
  });
  pages.push({ kind: "end" });
  if (pages.length % 2) pages.push({ kind: "blank" });
  return pages;
}

// ---- projective transform for the HTML page overlays --------------------------------------------
function solve(A, b) {
  const n = b.length;
  for (let i = 0; i < n; i++) {
    let p = i;
    for (let r = i + 1; r < n; r++) if (Math.abs(A[r][i]) > Math.abs(A[p][i])) p = r;
    [A[i], A[p]] = [A[p], A[i]]; [b[i], b[p]] = [b[p], b[i]];
    for (let r = i + 1; r < n; r++) {
      const f = A[r][i] / A[i][i];
      for (let c = i; c < n; c++) A[r][c] -= f * A[i][c];
      b[r] -= f * b[i];
    }
  }
  const x = new Array(n);
  for (let i = n - 1; i >= 0; i--) {
    let s = b[i];
    for (let c = i + 1; c < n; c++) s -= A[i][c] * x[c];
    x[i] = s / A[i][i];
  }
  return x;
}
function quadMatrix(w, hh, d) {
  const s = [[0, 0], [w, 0], [w, hh], [0, hh]], A = [], b = [];
  for (let i = 0; i < 4; i++) {
    const [x, y] = s[i], [X, Y] = d[i];
    A.push([x, y, 1, 0, 0, 0, -x * X, -y * X]); b.push(X);
    A.push([0, 0, 0, x, y, 1, -x * Y, -y * Y]); b.push(Y);
  }
  const [a, bb, c, dd, e, f, g, h2] = solve(A, b);
  return `matrix3d(${a},${dd},0,${g},${bb},${e},0,${h2},0,0,1,0,${c},${f},0,1)`;
}

// ---- procedural textures (no personal content) ------------------------------------------------------
function weaveTexture(fine) {
  const c = document.createElement("canvas"); c.width = c.height = 128;
  const x = c.getContext("2d");
  x.fillStyle = "#e8e8e8"; x.fillRect(0, 0, 128, 128);
  const step = fine ? 4 : 8;
  for (let i = 0; i < 128; i += step) {
    x.fillStyle = "rgba(0,0,0,.10)"; x.fillRect(i, 0, 1, 128);
    x.fillStyle = "rgba(255,255,255,.35)"; x.fillRect(0, i, 128, 1);
    x.fillStyle = "rgba(0,0,0,.05)"; x.fillRect(i + step / 2, 0, 1, 128);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
function paperTexture(kind, tint) {
  const c = document.createElement("canvas"); c.width = 440; c.height = 598;
  const x = c.getContext("2d");
  x.fillStyle = tint; x.fillRect(0, 0, 440, 598);
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 900; i++) { x.fillStyle = `rgba(120,95,60,${rnd() * 0.035})`; x.fillRect(rnd() * 440, rnd() * 598, 1 + rnd() * 2, 1); }
  x.strokeStyle = "rgba(76,104,102,.16)"; x.fillStyle = "rgba(62,86,83,.22)";
  if (kind === "lined") for (let y = 92; y < 570; y += 32) { x.beginPath(); x.moveTo(30, y); x.lineTo(410, y); x.stroke(); }
  if (kind === "dots") for (let yy = 40; yy < 580; yy += 22) for (let xx = 30; xx < 420; xx += 22) x.fillRect(xx, yy, 1.6, 1.6);
  if (kind === "grid") { x.strokeStyle = "rgba(74,105,102,.10)"; for (let p = 30; p < 440; p += 24) { x.beginPath(); x.moveTo(p, 0); x.lineTo(p, 598); x.stroke(); } for (let p = 20; p < 598; p += 24) { x.beginPath(); x.moveTo(0, p); x.lineTo(440, p); x.stroke(); } }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
function contactShadowTexture() {
  const c = document.createElement("canvas"); c.width = c.height = 256;
  const x = c.getContext("2d"), g = x.createRadialGradient(128, 128, 20, 128, 128, 126);
  g.addColorStop(0, "rgba(40,28,18,.55)"); g.addColorStop(0.6, "rgba(40,28,18,.22)"); g.addColorStop(1, "rgba(40,28,18,0)");
  x.fillStyle = g; x.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(c);
}

// ---- HTML page content (DOM APIs + textContent: saved text is never parsed as markup) ----------------
function fillPage(box, page, ctx) {
  box.textContent = "";
  const { sections, pages, openItem, goSection, navigate } = ctx;
  if (page.kind === "title") {
    box.append(h("p", "sb3d-kicker", "My Luneura"), h("h2", "", ctx.settings.title || "My Luneura"));
    if (ctx.settings.subtitle) box.append(h("p", "sb3d-sub", ctx.settings.subtitle));
    const nav = h("nav", "sb3d-contents"); nav.setAttribute("aria-label", "Contents");
    sections.forEach((sec, si) => {
      const b = h("button", "sb3d-toc"); b.type = "button";
      b.append(h("span", "", sec.title), h("small", "", sec.items.length ? `${sec.items.length} kept` : "nothing yet"));
      b.addEventListener("click", () => goSection(si));
      nav.append(b);
    });
    box.append(nav, h("p", "sb3d-note", "Only things you chose to keep appear here. Your private Journal stays separate."));
    return;
  }
  if (page.kind === "end") {
    box.append(h("p", "sb3d-kicker", "Private by design"), h("h2", "", "That's everything so far"));
    box.append(h("p", "sb3d-sub", "Nothing here is shared or interpreted. Keep something in any space and it will find its page. Full Journal entries never appear in this book."));
    const b = h("button", "sb3d-go", "Back to My Luneura"); b.type = "button";
    b.addEventListener("click", () => navigate("profile")); box.append(b);
    return;
  }
  if (page.kind === "blank") return;
  const sec = page.sec;
  box.append(h("p", "sb3d-kicker", page.continued ? `${sec.title} · continued` : "My Luneura"), h("h2", "", sec.title));
  if (!page.items.length) {
    box.append(h("p", "sb3d-sub", sec.empty));
    const b = h("button", "sb3d-go", `Open ${sec.space}`); b.type = "button";
    b.addEventListener("click", () => navigate(sec.route)); box.append(b);
  } else {
    const ul = h("ul", "sb3d-cards");
    page.items.forEach(item => {
      const li = h("li"), b = h("button", "sb3d-card"); b.type = "button";
      b.append(h("strong", "", item.title || "Something I kept"), h("span", "sb3d-clamp", item.text || ""), h("small", "", item.source || ""));
      b.setAttribute("aria-label", `${item.title || "Something I kept"}. Open full note`);
      b.addEventListener("click", () => openItem(item, b));
      li.append(b); ul.append(li);
    });
    box.append(ul);
  }
  box.append(h("span", "sb3d-pageno", String(pages.indexOf(page) + 1)));
}

// ---- mount -----------------------------------------------------------------------------------------------
export function mount(el, data, options = {}) {
  const sections = data.sections;
  const settings = Object.assign({}, data.settings);
  const pages = buildPages(sections);
  const L = pages.length / 2;
  const sp = clamp(0.3 / L, 0.013, 0.03);
  const stackH = L * sp;
  const B = CT / 2;                                     // top of the back cover = table-level page
  const yR = j => B + (L - j) * sp, yL = j => B + (j + 1) * sp;
  const sectionStart = sections.map((s, si) => pages.findIndex(p => p.kind === "section" && p.si === si));
  const motionOff = () => document.documentElement.classList.contains("reduce-motion") || matchMedia("(prefers-reduced-motion: reduce)").matches;
  const total = sections.reduce((n, s) => n + s.items.length, 0);

  el.textContent = "";
  const stage = h("div", "sb3d-stage"); stage.tabIndex = 0;
  stage.setAttribute("role", "group");
  stage.setAttribute("aria-label", "3D scrapbook. Use the buttons below, or the left and right arrow keys, to turn pages.");
  const overlay = h("div", "sb3d-overlay");
  const coverBox = h("div", "sb3d-cover-label"), leftBox = h("section", "sb3d-page sb3d-left"), rightBox = h("section", "sb3d-page sb3d-right");
  overlay.append(coverBox, leftBox, rightBox);
  stage.append(overlay);

  const controls = h("div", "sb3d-controls");
  const bOpen = h("button", "primary-action", "Open book"), bPrev = h("button", "text-action", "← Previous pages"), bNext = h("button", "text-action", "Next pages →");
  const pos = h("span", "sb3d-pos"), bBack = h("button", "text-action sb3d-back", "Back to the regular My Luneura");
  [bOpen, bPrev, bNext, bBack].forEach(b => (b.type = "button"));
  bOpen.setAttribute("aria-pressed", "false");
  controls.append(bOpen, bPrev, pos, bNext, bBack);
  const tabsNav = h("nav", "sb3d-tabs"); tabsNav.setAttribute("aria-label", "Jump to a section");
  sections.forEach((sec, si) => {
    const b = h("button", "sb3d-tab", sec.title); b.type = "button"; b.style.setProperty("--tab", TAB_COLORS[si % TAB_COLORS.length]);
    b.append(h("small", "", String(sec.items.length)));
    b.addEventListener("click", () => goSection(si)); tabsNav.append(b);
  });
  const status = h("p", "live-note sb3d-status"); status.setAttribute("aria-live", "polite");
  const flow = h("div", "sb3d-flow"); flow.hidden = true;
  const flowL = h("section", "sb3d-page sb3d-flowpage"), flowR = h("section", "sb3d-page sb3d-flowpage");
  flow.setAttribute("aria-label", "Current pages"); flow.append(flowL, flowR);

  const custom = h("details", "sb3d-custom");
  custom.append(h("summary", "", "Customize this book"));
  const grid = h("div", "sb3d-custom-grid");
  [["cover", "Cover"], ["accent", "Accent"], ["paper", "Paper"], ["bookmark", "Bookmark"], ["decor", "Decorations"]].forEach(([key, label]) => {
    const l = h("label", "", label), s = document.createElement("select");
    OPTIONS[key].forEach(([val, t]) => { const o = h("option", "", t); o.value = val; s.append(o); });
    s.value = settings[key] || OPTIONS[key][0][0];
    s.addEventListener("change", () => { settings[key] = s.value; options.onSetting?.(key, s.value); applyAppearance(); });
    l.append(s); grid.append(l);
  });
  custom.append(grid, h("p", "sb3d-note", "These settings are shared with the regular My Luneura book."));

  const dialog = h("div", "sb3d-dialog"); dialog.hidden = true;
  dialog.setAttribute("role", "dialog"); dialog.setAttribute("aria-labelledby", "sb3d-dlg-h");
  el.append(stage, controls, tabsNav, status, flow, custom, dialog);
  const say = msg => { status.textContent = msg; };

  // ---- WebGL --------------------------------------------------------------------------------------------------
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    if (!renderer.getContext()) throw new Error("no context");
  } catch (err) {
    el.classList.add("sb3d-nogl");
    stage.textContent = "";
    stage.append(h("p", "sb3d-fallback", "3D isn't available in this browser, so the book can't be shown here. Everything you kept is listed below, and the regular My Luneura book works the same."));
    controls.hidden = true; tabsNav.hidden = true; custom.hidden = true; flow.hidden = true;
    const back = h("button", "primary-action", "Back to the regular My Luneura"); back.type = "button";
    back.addEventListener("click", () => options.onNavigate?.("profile")); stage.append(back);
    options.onFallback?.();
    return () => {};
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  stage.prepend(renderer.domElement);
  renderer.domElement.setAttribute("aria-hidden", "true");

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(28, 1, 0.5, 60);
  scene.add(new THREE.HemisphereLight(0xfff6ea, 0xa8977f, 1.7));
  const sun = new THREE.DirectionalLight(0xfff0dc, 1.9);
  sun.position.set(-3.5, 7, 4.5); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 5; sun.shadow.bias = -0.0012; sun.shadow.normalBias = 0.035;
  Object.assign(sun.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 20 });
  scene.add(sun);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(16, 12), new THREE.ShadowMaterial({ opacity: 0.2 }));
  ground.rotation.x = -Math.PI / 2; ground.position.y = -CT / 2 - 0.002; ground.receiveShadow = true; scene.add(ground);
  const contact = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: contactShadowTexture(), transparent: true, depthWrite: false, opacity: 0.55 }));
  contact.rotation.x = -Math.PI / 2; contact.position.y = -CT / 2 - 0.001; scene.add(contact);

  const book = new THREE.Group(); scene.add(book);
  let ready = false, disposed = false, raf = 0, announce = false;

  const coverMat = new THREE.MeshStandardMaterial({ roughness: 0.9 });
  const endMat = new THREE.MeshStandardMaterial({ roughness: 0.95 });
  const labelMat = new THREE.MeshStandardMaterial({ color: "#f5ecd9", roughness: 0.95 });
  const paperMat = new THREE.MeshStandardMaterial({ roughness: 1, side: THREE.DoubleSide });
  const ribbonMat = new THREE.MeshStandardMaterial({ roughness: 0.6, side: THREE.DoubleSide });
  const weaveFine = weaveTexture(true), weaveCoarse = weaveTexture(false);
  let paperTex = null;
  const disposables = [coverMat, endMat, labelMat, paperMat, ribbonMat, weaveFine, weaveCoarse];

  const parts = {}, leaves = [], tabs = [], decors = [];
  let cover = null, ribbon = null;
  const cs = { t: 0, from: 0, to: 0, t0: 0, dur: COVER_MS };    // cover open amount 0..1
  let v = 0, open = false;                                        // v = leaves turned

  function applyAppearance() {
    const accent = ACCENTS[settings.accent] || ACCENTS.terracotta, style = settings.cover || "linen";
    let base = accent, map = weaveFine, rep = 5, rough = 0.95;
    if (style === "cloth") { base = shade(accent, -0.08).getStyle(); map = weaveCoarse; rep = 3; }
    else if (style === "paper") { base = shade(accent, 0.45).getStyle(); map = null; rough = 0.85; }
    else if (style === "minimal") { base = shade(accent, 0.12).getStyle(); map = null; rough = 0.7; }
    else if (style === "dark") { base = "#3a5557"; }
    else if (style === "warm") { base = "#c77660"; }
    coverMat.color.set(base); coverMat.roughness = rough; coverMat.map = map;
    if (map) map.repeat.set(rep, rep * 1.3);
    coverMat.needsUpdate = true;
    endMat.color.set(shade(accent, 0.9)); labelMat.color.set(style === "dark" ? "#eadfca" : "#f5ecd9");
    const kind = settings.paper || "warm";
    paperTex?.dispose(); paperTex = paperTexture(kind, PAPERS[kind] || PAPERS.warm); paperMat.map = paperTex; paperMat.needsUpdate = true;
    const bm = BOOKMARKS[settings.bookmark];
    if (ribbon) { ribbon.visible = Boolean(bm); if (bm) ribbonMat.color.set(bm); }
    overlay.style.setProperty("--sb3d-accent", accent);
    stage.dataset.paper = kind; stage.dataset.cover = style;
    rebuildDecor(); requestRender();
  }

  // leaf bending (hinge at the spine, tip lags while turning) ----------------------------------------------------
  function frame(s, p, y0) {
    const th = Math.PI * p, k = 0.95 * Math.sin(th) / LEAF_W;
    let x, y;
    if (Math.abs(k) < 1e-5) { x = s * Math.cos(th); y = s * Math.sin(th); }
    else { x = (Math.sin(th) - Math.sin(th - k * s)) / k; y = (Math.cos(th - k * s) - Math.cos(th)) / k; }
    return { x, y: y0 + y + Math.sin(th) * 0.045, phi: th - k * s };
  }
  const y0For = (j, p) => yR(j) + (yL(j) - yR(j)) * p;
  function updateLeaf(j) {
    const lf = leaves[j]; if (!lf) return;
    const p = lf.p, y0 = y0For(j, p), pos = lf.geo.attributes.position, rest = lf.rest;
    for (let i = 0; i < pos.count; i++) { const f = frame(rest[i * 3], p, y0); pos.setXYZ(i, f.x, f.y, rest[i * 3 + 2]); }
    pos.needsUpdate = true; lf.geo.computeVertexNormals(); lf.geo.computeBoundingSphere();
    const tb = tabs.find(t => t.leaf === j);
    if (tb) { const f = frame(LEAF_W - 0.02, p, y0); tb.mesh.position.set(f.x, f.y, tb.z); tb.mesh.rotation.z = f.phi; }
    decors.forEach(d => { if (d.leaf === j) placeDecor(d, p, y0); });
  }
  function placeDecor(d, p, y0) {
    const f = frame(d.s, p, y0), off = (d.back ? -1 : 1) * 0.0045;
    d.mesh.position.set(f.x - Math.sin(f.phi) * off, f.y + Math.cos(f.phi) * off, d.z);
    d.mesh.rotation.set(d.back ? Math.PI : 0, d.yaw, f.phi);
  }

  // decorations: muted, sparse, always in page margins ------------------------------------------------------------------
  function decorFor(pageIdx, back) {
    const kind = settings.decor || "botanical"; if (kind === "minimal") return [];
    const near = back ? 0.3 : LEAF_W - 0.3, far = back ? LEAF_W - 0.3 : 0.32, topZ = -LEAF_H / 2 + 0.24, botZ = LEAF_H / 2 - 0.3, sgn = pageIdx % 4 < 2 ? 1 : -1, out = [];
    if (kind === "botanical") {
      out.push({ name: "Deco_Tape", s: near, z: topZ - 0.06, yaw: sgn * 0.7, scale: 0.9 });
      if (pageIdx % 3 !== 1) out.push({ name: "Deco_Sprig", s: far, z: botZ - 0.1, yaw: Math.PI / 2 + sgn * 0.5, scale: 0.85 });
    } else {
      const nm = kind === "stars" ? "Deco_Star" : "Deco_Heart";
      out.push({ name: nm, s: near, z: topZ, yaw: sgn * 0.35, scale: 1 });
      if (pageIdx % 3 === 0) out.push({ name: nm, s: far, z: botZ, yaw: -sgn * 0.5, scale: 0.7 });
    }
    return out;
  }
  function rebuildDecor() {
    if (!ready) return;
    decors.splice(0).forEach(d => book.remove(d.mesh));
    for (let j = 0; j < L; j++) for (const back of [false, true]) {
      decorFor(2 * j + (back ? 1 : 0), back).forEach(spec => {
        const src = parts[spec.name]; if (!src) return;
        const mesh = src.clone(); mesh.scale.setScalar(spec.scale);
        mesh.traverse(o => { if (o.isMesh) o.receiveShadow = true; });
        book.add(mesh);
        const d = Object.assign({ leaf: j, back, mesh }, spec); decors.push(d);
        placeDecor(d, leaves[j].p, y0For(j, leaves[j].p));
      });
    }
  }

  // build the book from the Blender model --------------------------------------------------------------------------------------
  new GLTFLoader().load(options.modelUrl, gltf => {
    if (disposed) return;
    gltf.scene.traverse(o => { if (o.name && !parts[o.name]) parts[o.name] = o; });
    if (["BackCover", "Cover", "Spine", "Leaf", "Tab", "Ring", "Bookmark"].some(n => !parts[n])) { say("The 3D book model is incomplete. Use the regular My Luneura book."); options.onFallback?.(); return; }
    const mk = (name, mat) => { const m = parts[name].clone(); m.traverse(o => { if (o.isMesh) { if (mat) o.material = mat; o.castShadow = o.receiveShadow = true; } }); return m; };
    const backCover = mk("BackCover", coverMat); backCover.position.set(W / 2, 0, 0); book.add(backCover);
    const spine = mk("Spine", coverMat); spine.scale.y = (stackH + 2 * CT) / 0.34; spine.position.set(0, stackH / 2, 0); book.add(spine);
    cover = parts.Cover.clone();
    cover.traverse(o => {
      if (!o.isMesh) return;
      o.castShadow = o.receiveShadow = true;
      const n = o.material?.name;
      o.material = n === "Endpaper" ? endMat : n === "CoverLabel" ? labelMat : coverMat;
    });
    book.add(cover);
    for (let i = 0; i < 9; i++) {
      const r = mk("Ring", null);
      r.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); disposables.push(o.material); } });
      r.scale.setScalar(Math.max(1, (stackH + 0.12) / 0.2));
      r.position.set(0.02, B + stackH / 2 + 0.01, -LEAF_H / 2 + 0.3 + i * (LEAF_H - 0.6) / 8);
      book.add(r);
    }
    ribbon = mk("Bookmark", ribbonMat); ribbon.scale.z = 0.86; book.add(ribbon);
    for (let j = 0; j < L; j++) {
      const m = parts.Leaf.clone(); m.geometry = parts.Leaf.geometry.clone(); m.material = paperMat; m.castShadow = true; m.receiveShadow = false; m.frustumCulled = false;
      book.add(m); leaves.push({ mesh: m, geo: m.geometry, rest: Float32Array.from(m.geometry.attributes.position.array), p: 0, from: 0, to: 0, t0: 0 });
    }
    sections.forEach((sec, si) => {
      const start = sectionStart[si]; if (start < 0) return;
      const mesh = mk("Tab", null);
      mesh.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); o.material.color.set(TAB_COLORS[si % TAB_COLORS.length]); disposables.push(o.material); } });
      mesh.userData.section = si;
      book.add(mesh); tabs.push({ mesh, leaf: Math.floor(start / 2), si, z: -LEAF_H / 2 + 0.42 + si * 0.46 });
    });
    ready = true;
    applyAppearance();
    for (let j = 0; j < L; j++) updateLeaf(j);
    size();
    say(total ? "The book is ready. Open it to see what you kept." : "Your book is ready. You haven't kept anything yet, so its pages are empty for now.");
    if (options.autoOpen) setOpen(true);
  }, undefined, () => { say("The 3D book model could not load. Use the regular My Luneura book."); options.onFallback?.(); });

  function layoutStatic() {
    const t = ease(cs.t), closedY = B + stackH + CT / 2 + 0.004;
    if (cover) { cover.position.set(0, closedY * (1 - t) + Math.sin(Math.PI * cs.t) * 0.06, 0); cover.rotation.z = Math.PI * t; }
    if (ribbon) ribbon.position.set(0.15, (v >= L ? B : yR(v)) + 0.005, -0.5);
    book.position.x = -W / 2 * (1 - t);
    contact.scale.set(2.9 + 2.3 * t, 3.7, 1);
    book.updateMatrixWorld(true);
  }

  const PITCH = 66 * Math.PI / 180;
  function placeCamera() {
    const tv = Math.tan(camera.fov * Math.PI / 360), t = ease(cs.t);
    const d = Math.max((1.45 + 1.05 * t) / (tv * camera.aspect), 2.05 / tv);
    camera.position.set(0, Math.sin(PITCH) * d, Math.cos(PITCH) * d + 0.1);
    camera.lookAt(0, 0.1, 0.1); camera.updateMatrixWorld(true);
  }

  let compact = false;
  function size() {
    const w = stage.clientWidth || 600, hh = stage.clientHeight || 420;
    renderer.setSize(w, hh, false); camera.aspect = w / hh; camera.updateProjectionMatrix();
    compact = w < 720; el.classList.toggle("sb3d-compact", compact);
    requestRender();
  }

  // HTML overlays pinned to the pages / cover label ---------------------------------------------------------------------------------
  const ctx = {
    sections, pages, settings,
    openItem: (item, opener) => openDetail(item, opener),
    goSection: si => goSection(si),
    navigate: route => options.onNavigate?.(route),
  };
  const pageAt = side => (side === "left" ? (v === 0 ? { kind: "title" } : pages[2 * (v - 1) + 1]) : (v >= L ? null : pages[2 * v]));
  let shownKey = "";
  function refreshContent() {
    if (!open || animating()) return;
    const key = `${v}|${settings.title}|${settings.subtitle}`; if (key === shownKey) return; shownKey = key;
    const lp = pageAt("left"), rp = pageAt("right");
    leftBox.textContent = rightBox.textContent = flowL.textContent = flowR.textContent = "";
    if (lp) { fillPage(leftBox, lp, ctx); fillPage(flowL, lp, ctx); }
    if (rp) { fillPage(rightBox, rp, ctx); fillPage(flowR, rp, ctx); }
    leftBox.setAttribute("aria-label", v === 0 ? "Inside front cover" : `Page ${2 * v}`);
    rightBox.setAttribute("aria-label", v >= L ? "Inside back cover" : `Page ${2 * v + 1}`);
  }
  const screenPt = (x, y, z, rect) => {
    const p = book.localToWorld(new THREE.Vector3(x, y, z)).project(camera);
    return [(p.x * 0.5 + 0.5) * rect.width, (-p.y * 0.5 + 0.5) * rect.height];
  };
  function updateOverlay() {
    const settled = ready && !animating(), showPages = open && settled && !compact && cs.t >= 1;
    leftBox.style.visibility = rightBox.style.visibility = showPages ? "visible" : "hidden";
    flow.hidden = !(open && compact && settled && cs.t >= 1);
    const showCover = ready && settled && !open && cs.t <= 0;
    coverBox.style.visibility = showCover ? "visible" : "hidden";
    const rect = { width: stage.clientWidth, height: stage.clientHeight };
    if (showCover) {
      const y = B + stackH + CT + 0.014, hw = LABEL.w / 2, hd = LABEL.d / 2;
      const q = [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]].map(([x, z]) => screenPt(LABEL.cx + x, y, LABEL.cz + z, rect));
      coverBox.style.width = "260px"; coverBox.style.height = "180px"; coverBox.style.transform = quadMatrix(260, 180, q);
    }
    if (showPages) {
      for (const [box, side] of [[leftBox, "left"], [rightBox, "right"]]) {
        const y = side === "left" ? (v === 0 ? B + 0.002 : yL(v - 1)) : (v >= L ? B : yR(v));
        const x0 = side === "left" ? -LEAF_W : 0, x1 = side === "left" ? 0 : LEAF_W, hz = LEAF_H / 2;
        const q = [[x0, -hz], [x1, -hz], [x1, hz], [x0, hz]].map(([x, z]) => screenPt(x, y, z, rect));
        box.style.width = PAGE_PX.w + "px"; box.style.height = PAGE_PX.h + "px"; box.style.transform = quadMatrix(PAGE_PX.w, PAGE_PX.h, q);
      }
    }
    stage.classList.toggle("is-closed", !open);
  }
  function buildCoverLabel() {
    coverBox.textContent = "";
    const b = h("button", "sb3d-cover-btn"); b.type = "button";
    b.append(h("small", "", "MY LUNEURA"), h("strong", "", settings.title || "My Luneura"), h("span", "", total ? `${total} thing${total === 1 ? "" : "s"} I chose to keep` : "Nothing kept yet"), h("em", "", "Open my book"));
    b.addEventListener("click", () => setOpen(true)); coverBox.append(b);
  }
  buildCoverLabel();

  // detail dialog for one kept item -----------------------------------------------------------------------------------------------------
  let dialogOpener = null;
  function openDetail(item, opener) {
    dialogOpener = opener; dialog.textContent = "";
    const hd = h("h3", "", item.title || "Something I kept"); hd.id = "sb3d-dlg-h";
    dialog.append(h("p", "sb3d-kicker", item.source || "Kept"), hd, h("p", "sb3d-dlg-text", item.text || ""));
    if (item.note) dialog.append(h("p", "sb3d-dlg-note", `My note: ${item.note}`));
    const row = h("div", "sb3d-dlg-actions");
    if (item.route) { const g = h("button", "primary-action", `Open in ${item.space || "its space"}`); g.type = "button"; g.addEventListener("click", () => { closeDetail(false); options.onNavigate?.(item.route); }); row.append(g); }
    const c = h("button", "text-action", "Close"); c.type = "button"; c.addEventListener("click", () => closeDetail(true)); row.append(c);
    dialog.append(row); dialog.hidden = false; c.focus();
    dialog.scrollIntoView?.({ block: "nearest", behavior: motionOff() ? "auto" : "smooth" });
  }
  function closeDetail(restore) { dialog.hidden = true; if (restore && dialogOpener?.isConnected) dialogOpener.focus(); dialogOpener = null; }
  dialog.addEventListener("keydown", e => { if (e.key === "Escape") { e.stopPropagation(); closeDetail(true); } });

  // state + animation ---------------------------------------------------------------------------------------------------------------------------
  const animating = () => cs.t !== cs.to || leaves.some(l => l.p !== l.to);
  function describe() {
    if (!open) return "Book closed.";
    const left = v === 0 ? "the inside front cover" : `page ${2 * v}`, right = v >= L ? "the inside back cover" : `page ${2 * v + 1}`;
    return `Showing ${left} and ${right}. Spread ${v + 1} of ${L + 1}.`;
  }
  function syncControls() {
    bOpen.textContent = open ? "Close book" : "Open book"; bOpen.setAttribute("aria-pressed", String(open));
    bPrev.disabled = !open || v <= 0; bNext.disabled = !open || v >= L;
    pos.textContent = open ? `Pages ${v === 0 ? "inside cover" : 2 * v}${v >= L ? " · back cover" : ` – ${2 * v + 1}`}` : "Closed";
    const cur = open ? pages[v >= L ? pages.length - 1 : 2 * v] : null;
    tabsNav.querySelectorAll("button").forEach((b, i) => b.setAttribute("aria-current", cur && cur.kind === "section" && cur.si === i ? "true" : "false"));
  }
  function setLeafTargets(target, quick) {
    const reduced = motionOff(), now = performance.now();
    const idx = [...Array(L).keys()], seq = target > v ? idx.filter(j => j >= v && j < target) : idx.filter(j => j >= target && j < v).reverse();
    seq.forEach((j, k) => {
      const lf = leaves[j], to = j < target ? 1 : 0;
      if (reduced) { lf.p = lf.to = lf.from = to; updateLeaf(j); }
      else { lf.from = lf.p; lf.to = to; lf.t0 = now + k * STAGGER_MS * (quick ? 0.5 : 1); }
    });
    v = target;
  }
  function afterChange() { shownKey = ""; announce = true; syncControls(); requestRender(); }
  function goTo(target) {
    if (!ready) return; target = clamp(target, 0, L);
    closeDetail(false);
    if (!open) { setOpen(true, target); return; }
    if (target === v) return;
    setLeafTargets(target); afterChange();
  }
  function setOpen(want, thenView) {
    if (!ready || (want === open && thenView == null)) return;
    closeDetail(false);
    const reduced = motionOff(), now = performance.now();
    if (want) {
      open = true; cs.from = cs.t; cs.to = 1; cs.t0 = now; cs.dur = COVER_MS;
      if (reduced) cs.t = cs.from = 1;
      if (thenView) { if (reduced) setLeafTargets(clamp(thenView, 0, L)); else setTimeout(() => { if (!disposed) { setLeafTargets(clamp(thenView, 0, L)); afterChange(); } }, COVER_MS * 0.55); }
    } else {
      const delay = v > 0 && !reduced ? 380 + Math.min(v, 6) * 40 : 0;
      setLeafTargets(0, true);
      open = false; cs.from = cs.t; cs.to = 0; cs.t0 = now + delay; cs.dur = COVER_MS;
      if (reduced) cs.t = cs.from = 0;
    }
    afterChange();
  }
  function goSection(si) { const start = sectionStart[si]; if (start >= 0) goTo(start % 2 === 0 ? start / 2 : (start + 1) / 2); }

  bOpen.addEventListener("click", () => setOpen(!open));
  bPrev.addEventListener("click", () => goTo(v - 1));
  bNext.addEventListener("click", () => goTo(v + 1));
  bBack.addEventListener("click", () => options.onNavigate?.("profile"));

  // render on demand: the loop only runs while something is moving ------------------------------------------------------------------------------
  function requestRender() { if (!raf && !disposed) raf = requestAnimationFrame(tick); }
  function tick() {
    raf = 0; if (disposed) return;
    const now = performance.now();
    if (cs.t !== cs.to && now >= cs.t0) {
      const k = clamp((now - cs.t0) / cs.dur, 0, 1);
      cs.t = k >= 1 ? cs.to : cs.from + (cs.to - cs.from) * k;
    }
    leaves.forEach((lf, j) => {
      if (lf.p === lf.to || now < lf.t0) return;
      const k = clamp((now - lf.t0) / FLIP_MS, 0, 1);
      lf.p = k >= 1 ? lf.to : lf.from + (lf.to - lf.from) * ease(k);
      updateLeaf(j);
    });
    layoutStatic(); placeCamera(); renderer.render(scene, camera);
    updateOverlay(); refreshContent();
    if (animating()) raf = requestAnimationFrame(tick);
    else if (announce) { announce = false; say(describe()); }
  }

  // pointer interaction: cover, tabs, page edges, swipe -----------------------------------------------------------------------------------------------
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), cv = renderer.domElement;
  function pick(e) {
    if (!ready || animating()) return null;
    const r = cv.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    if (!open) return ray.intersectObject(cover, true)[0] ? { kind: "cover" } : null;
    const th = ray.intersectObjects(tabs.map(t => t.mesh), true)[0];
    if (th) { let o = th.object; while (o && o.userData.section == null) o = o.parent; if (o) return { kind: "tab", si: o.userData.section }; }
    const pt = new THREE.Vector3();
    if (ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -(v >= L ? B : yR(v))), pt)) {
      const local = book.worldToLocal(pt);
      if (Math.abs(local.z) < LEAF_H / 2 + 0.05) {
        if (local.x > LEAF_W * 0.84 && local.x < W + 0.2 && v < L) return { kind: "next" };
        if (local.x < -LEAF_W * 0.84 && local.x > -W - 0.2 && v > 0) return { kind: "prev" };
      }
    }
    return null;
  }
  const act = hit => { if (!hit) return; if (hit.kind === "cover") setOpen(true); else if (hit.kind === "tab") goSection(hit.si); else if (hit.kind === "next") goTo(v + 1); else if (hit.kind === "prev") goTo(v - 1); };
  let down = null, hoverRaf = 0;
  cv.addEventListener("pointerdown", e => { down = { x: e.clientX, y: e.clientY }; });
  cv.addEventListener("pointerup", e => {
    if (!down) return; const dx = e.clientX - down.x, dy = e.clientY - down.y; down = null;
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.5) { if (open) goTo(v + (dx < 0 ? 1 : -1)); return; }
    if (Math.abs(dx) < 8 && Math.abs(dy) < 8) act(pick(e));
  });
  cv.addEventListener("pointerleave", () => { down = null; });
  cv.addEventListener("pointermove", e => { if (hoverRaf) return; hoverRaf = requestAnimationFrame(() => { hoverRaf = 0; cv.style.cursor = pick(e) ? "pointer" : "default"; }); });
  stage.addEventListener("keydown", e => {
    if (!dialog.hidden || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === "ArrowRight" && open) { e.preventDefault(); goTo(v + 1); }
    else if (e.key === "ArrowLeft" && open) { e.preventDefault(); goTo(v - 1); }
    else if ((e.key === "Enter" || e.key === " ") && e.target === stage) { e.preventDefault(); setOpen(!open); }
  });
  const ro = typeof ResizeObserver === "function" ? new ResizeObserver(() => size()) : null;
  ro?.observe(stage);
  size(); syncControls();

  return function dispose() {
    disposed = true; cancelAnimationFrame(raf); cancelAnimationFrame(hoverRaf); ro?.disconnect();
    paperTex?.dispose();
    book.traverse(o => { if (o.isMesh) o.geometry?.dispose(); });
    disposables.forEach(d => d.dispose());
    contact.material.map.dispose(); contact.material.dispose(); contact.geometry.dispose(); ground.geometry.dispose(); ground.material.dispose();
    renderer.dispose(); renderer.domElement.remove();
  };
}
