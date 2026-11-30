// The studio overview: a fixed-camera miniature room with four station set-pieces on the desk.
// Hovering or focusing a station highlights it; picking one opens it. The room is never required:
// every station is also reachable from the tab row and, in the simple view, from plain cards.
import { THREE, makeLights, tintObject, ownMaterials, setEmissive, fitCamera, ndcFromEvent, ownerOf, disposeObject } from "./three-kit.js";
import { DEFAULT_TINTS } from "./garden-model.js";
import { h } from "./lab-common.js";

import { STATIONS } from "./stations.js";

const SPOTS = { garden: [-1.2, -0.52], orb: [1.28, -0.5], table: [-1.2, 0.52], box: [1.28, 0.55] };
const DESK_Y = 0.82;

export function createRoom3D({ stage, lib, overlay, onOpen, reduced }) {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 80);
  makeLights(scene, { shadowSize: stage.shadowSize, bounds: 5.2, key: new THREE.Vector3(-2.8, 6.6, 3.6), keyIntensity: 2.3 });

  ["Room_Floor", "Room_Wall", "Room_Window", "Room_Rug", "Room_Desk", "Room_Shelf"].forEach(n => scene.add(lib.get(n, { cast: n !== "Room_Floor" && n !== "Room_Wall" })));
  const lamp = lib.get("Room_Lamp"); lamp.position.set(0.05, DESK_Y, -0.78); lamp.rotation.y = Math.PI * 0.08; scene.add(lamp);
  const book = lib.get("Room_Notebook"); book.scale.setScalar(0.58); book.position.set(0.05, DESK_Y, 0.52); book.rotation.y = -0.16; scene.add(book);
  const mug = lib.get("Room_Mug"); mug.scale.setScalar(0.9); mug.position.set(0.36, DESK_Y, -0.02); scene.add(mug);
  const pens = lib.get("Room_Pencils"); pens.position.set(-0.3, DESK_Y, -0.05); scene.add(pens);

  const groups = {};
  function station(id) {
    const g = new THREE.Group();
    g.userData.stationId = id;
    g.position.set(SPOTS[id][0], DESK_Y, SPOTS[id][1]);
    groups[id] = g; scene.add(g);
    return g;
  }
  const add = (g, name, { s = 1, x = 0, y = 0, z = 0, ry = 0, tint } = {}) => {
    const p = lib.get(name);
    if (tint) tintObject(ownMaterials(p), { ...DEFAULT_TINTS, ...tint });
    p.scale.setScalar(s); p.position.set(x, y, z); p.rotation.y = ry;
    g.add(p); return p;
  };
  let g;
  // Garden
  g = station("garden");
  { const k = 0.37; const bed = add(g, "Garden_Bed", { s: k });
    add(g, "Garden_StoneRound", { s: k * 1.3, x: -0.34, z: 0.14, ry: 0.4, tint: { Tint_Stone: "#9aa3b2" } });
    add(g, "Garden_Pebbles", { s: k * 1.3, x: -0.05, z: 0.26, tint: { Tint_Stone: "#eadfc9" } });
    add(g, "Garden_Fern", { s: k * 1.3, x: 0.36, z: -0.12, ry: 0.6, tint: { Tint_Leaf: "#86a47c" } });
    add(g, "Garden_Flower", { s: k * 1.3, x: 0.14, z: 0.04, tint: { Tint_Bloom: "#dcaaa8" } });
    add(g, "Garden_Mushroom", { s: k * 1.3, x: -0.26, z: -0.2, ry: 0.3, tint: { Tint_Cap: "#cf8f90" } });
    add(g, "Garden_Lantern", { s: k * 1.3, x: 0.46, z: 0.2, tint: { Tint_Roof: "#8f80b4" } }); }
  // Orb
  g = station("orb");
  { const k = 0.62; add(g, "Orb_Stand", { s: k });
    const o = add(g, "Orb_Sphere", { s: k, y: 0.745 * k });
    o.traverse(m => { if (m.isMesh) { m.castShadow = false; } });
    add(g, "Orb_Pebbles", { s: k, tint: { Tint_Stone: "#bdb1d6" } }); }
  // Sensory table
  g = station("table");
  { const k = 0.34; add(g, "Sens_Table", { s: k });
    add(g, "Sens_Tray", { s: k, x: 0.0, z: 0.02 });
    add(g, "Sens_Star", { s: k * 1.2, x: -0.03, z: 0.03, y: 0.07 * k, ry: 0.4, tint: { Tint_Soft: "#dcaaa8" } });
    add(g, "Sens_StoneA", { s: k * 1.2, x: -0.38, z: -0.2, y: 0.01, tint: {} });
    add(g, "Sens_Spinner", { s: k * 1.2, x: 0.38, z: -0.16, ry: 0.3, y: 0.01, tint: { Tint_Smooth: "#b9aad3" } });
    add(g, "Sens_Ring", { s: k * 1.2, x: 0.4, z: 0.22, y: 0.01, tint: { Tint_Smooth: "#a9bca3" } }); }
  // Box
  g = station("box");
  { const k = 0.58; add(g, "Box_Base", { s: k }); const lid = add(g, "Box_Lid", { s: k, z: -0.5 * k, y: 0.62 * k });
    lid.rotation.x = 0; // closed
    const card = add(g, "Box_Card", { s: k * 0.75, x: 0.1, y: 0.1, z: 0.0, tint: { Tint_Card: "#dcaaa8" } }); card.visible = false; }

  // station highlight + hover
  groups && Object.values(groups).forEach(gr => ownMaterials(gr));

  const pills = {};
  STATIONS.forEach(s => {
    const b = h("button", { class: "lab-pill", type: "button", dataset: { station: s.id }, onclick: () => onOpen(s.id) },
      h("span", { class: "lab-pill-glyph", "aria-hidden": "true" }, s.glyph), h("span", { class: "lab-pill-long" }, s.name), h("span", { class: "lab-pill-short", "aria-hidden": "true" }, s.short));
    b.addEventListener("pointerenter", () => setHover(s.id));
    b.addEventListener("pointerleave", () => setHover(null));
    b.addEventListener("focus", () => setHover(s.id));
    b.addEventListener("blur", () => setHover(null));
    overlay.append(b); pills[s.id] = b;
  });

  let hover = null, aspect = 1, disposed = false;
  function setHover(id) {
    if (hover === id) return;
    hover = id;
    for (const [sid, gr] of Object.entries(groups)) {
      setEmissive(gr, "#fff3e0", sid === id ? 0.16 : 0);
      if (!reduced()) gr.position.y = DESK_Y + (sid === id ? 0.025 : 0);
      pills[sid].classList.toggle("is-hover", sid === id);
    }
    stage.canvas.style.cursor = id ? "pointer" : "";
    stage.invalidate();
  }

  function layoutPills() {
    const w = stage.size.w || 1, hh = stage.size.h || 1;
    camera.updateMatrixWorld();
    for (const [id, gr] of Object.entries(groups)) {
      const box = new THREE.Box3().setFromObject(gr);
      // back-row labels sit above their station, front-row labels hang just below it, so no label covers another station
      const below = id === "table" || id === "box";
      const v = new THREE.Vector3((box.min.x + box.max.x) / 2, below ? box.min.y : box.max.y, below ? box.max.z : (box.min.z + box.max.z) / 2).project(camera);
      const pill = pills[id];
      pill.classList.toggle("is-below", below);
      pill.style.left = `${((v.x + 1) / 2) * 100}%`;
      pill.style.top = `${((1 - v.y) / 2) * 100}%`;
    }
  }

  function fit() {
    // Wide, cosy framing of the desk with the window above; on tall (phone) screens zoom to the desk.
    const tall = aspect < 0.9;
    fitCamera(camera, aspect, {
      center: new THREE.Vector3(0, tall ? 0.95 : 1.28, 0.0), halfW: tall ? 2.2 : 3.1, halfH: tall ? 1.7 : 1.78,
      dir: new THREE.Vector3(0, tall ? 0.7 : 0.46, 1), margin: 1.0,
    });
    layoutPills();
  }

  const view = { scene, camera, onResize(w, hh) { aspect = w / hh; fit(); } };
  const ray = new THREE.Raycaster();
  const canvas = stage.canvas;
  let down = null;
  const pickStation = e => {
    ray.setFromCamera(ndcFromEvent(canvas, e), camera);
    const hit = ray.intersectObjects(Object.values(groups), true)[0];
    return hit ? ownerOf(hit.object, "stationId").userData.stationId : null;
  };
  let hoverRaf = 0;
  const onMove = e => {
    if (e.pointerType !== "mouse" || hoverRaf) return;
    const ev = { clientX: e.clientX, clientY: e.clientY };
    hoverRaf = requestAnimationFrame(() => { hoverRaf = 0; if (!disposed) setHover(pickStation(ev)); });
  };
  const onDown = e => { down = { x: e.clientX, y: e.clientY }; };
  const onUp = e => {
    if (!down) return;
    const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y); down = null;
    if (moved < 8) { const id = pickStation(e); if (id) onOpen(id); }
  };
  const onLeave = () => setHover(null);
  canvas.addEventListener("pointermove", onMove);
  canvas.addEventListener("pointerdown", onDown);
  canvas.addEventListener("pointerup", onUp);
  canvas.addEventListener("pointerleave", onLeave);

  return {
    pills,
    activate() { stage.setView(view); layoutPills(); },
    layoutPills,
    dispose() {
      disposed = true; cancelAnimationFrame(hoverRaf);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointerleave", onLeave);
      canvas.style.cursor = "";
      Object.values(pills).forEach(p => p.remove());
      scene.traverse(o => { if (o.isMesh) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { if (m.userData.__own) m.dispose(); }); });
      scene.clear();
    },
  };
}
