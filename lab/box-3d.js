// Thoughts & Feelings Box: 3D view. The box, its hinged lid and the cards are 3D; every word is real
// HTML in the panel. Cards carry only a colour (no text is ever drawn into a texture), so what a
// person writes can't end up in any asset. The lid opens and closes in a short, skippable motion
// (instant when Reduce motion is on). The camera never moves.
import { THREE, makeLights, tintObject, ownMaterials, fitCamera, ndcFromEvent, ownerOf, disposeObject } from "./three-kit.js";
import { cardHex } from "./box-model.js";

const BOX = { w: 1.5, d: 1.0, h: 0.62 };
const OPEN = -THREE.MathUtils.degToRad(112);
const MAX_VISIBLE = 9;

export function createBox3D({ model, stage, lib, reduced, onPickCard, onToggleLid }) {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 40);
  makeLights(scene, { shadowSize: stage.shadowSize, bounds: 2.6, key: new THREE.Vector3(-2.2, 5, 3.4), keyIntensity: 2.1 });

  const ground = new THREE.Mesh(new THREE.PlaneGeometry(16, 12), new THREE.MeshStandardMaterial({ color: "#e3dcee", roughness: 1 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true;
  ground.userData.ownGeometry = true; ground.material.userData.ownMaterial = true;
  scene.add(ground);

  const base = lib.get("Box_Base"); scene.add(base);
  const hinge = new THREE.Group(); hinge.position.set(0, BOX.h, -BOX.d / 2); scene.add(hinge);
  const lid = lib.get("Box_Lid"); lid.userData.lid = true; hinge.add(lid);
  const cardLayer = new THREE.Group(); scene.add(cardLayer);

  let lidAngle = model.boxOpen ? OPEN : 0, lidTarget = lidAngle, aspect = 1, disposed = false, raf = 0;
  hinge.rotation.x = lidAngle;

  const cardGroups = new Map();
  function sync() {
    if (disposed) return;
    const live = new Set(model.cards.map(c => c.id));
    for (const [id, g] of cardGroups) if (!live.has(id)) { cardLayer.remove(g); disposeObject(g); cardGroups.delete(id); }
    const shown = model.cards.slice(-MAX_VISIBLE);
    model.cards.forEach(c => { if (!shown.includes(c) && cardGroups.has(c.id)) { cardLayer.remove(cardGroups.get(c.id)); disposeObject(cardGroups.get(c.id)); cardGroups.delete(c.id); } });
    shown.forEach((c, i) => {
      let g = cardGroups.get(c.id);
      if (g && g.userData.color !== c.color) { cardLayer.remove(g); disposeObject(g); cardGroups.delete(c.id); g = null; }
      if (!g) {
        g = new THREE.Group(); g.userData.cardId = c.id; g.userData.color = c.color;
        const part = lib.get("Box_Card"); ownMaterials(part); tintObject(part, { Tint_Card: cardHex(c.color) });
        g.add(part); cardLayer.add(g); cardGroups.set(c.id, g);
      }
      const out = model.openId === c.id;
      const n = shown.length, z = out ? 0.7 : -0.32 + (n > 1 ? (i / (n - 1)) * 0.66 : 0.3);
      g.position.set(out ? 0.78 : ((i * 37) % 7 - 3) * 0.02, out ? 0.0 : 0.07, out ? 0.7 : z);
      g.rotation.set(out ? THREE.MathUtils.degToRad(-12) : THREE.MathUtils.degToRad(-5), out ? -0.22 : (((i * 53) % 9) - 4) * 0.01, 0);
      g.scale.setScalar(out ? 1.04 : 0.96);
      g.visible = model.boxOpen || out;
    });
    setLid(model.boxOpen);
    stage.invalidate();
  }

  function setLid(open) {
    lidTarget = open ? OPEN : 0;
    if (reduced()) { cancelAnimationFrame(raf); raf = 0; lidAngle = lidTarget; hinge.rotation.x = lidAngle; stage.invalidate(); return; }
    if (!raf && Math.abs(lidAngle - lidTarget) > 1e-3) raf = requestAnimationFrame(animateLid);
  }
  let last = 0;
  function animateLid(ts) {
    raf = 0;
    const dt = last ? Math.min(0.05, (ts - last) / 1000) : 0.016; last = ts;
    const d = lidTarget - lidAngle, stepA = Math.sign(d) * Math.min(Math.abs(d), dt * 5.2);
    lidAngle += stepA; hinge.rotation.x = lidAngle; stage.invalidate();
    if (Math.abs(lidTarget - lidAngle) > 1e-3) raf = requestAnimationFrame(animateLid); else last = 0;
  }

  const ray = new THREE.Raycaster();
  const canvas = stage.canvas;
  const pick = e => {
    ray.setFromCamera(ndcFromEvent(canvas, e), camera);
    const hit = ray.intersectObjects([lid, base, ...cardGroups.values()], true)[0];
    if (!hit) return null;
    const card = ownerOf(hit.object, "cardId");
    if (card) return { card: card.userData.cardId };
    return { lid: true };
  };
  let down = null;
  const onDown = e => { down = { x: e.clientX, y: e.clientY }; };
  const onUp = e => {
    if (!down) return; const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y); down = null;
    if (moved > 8) return;
    const p = pick(e); if (!p) return;
    if (p.card) onPickCard?.(p.card); else onToggleLid?.();
  };
  const onMove = e => { if (e.pointerType === "mouse") { const p = pick(e); canvas.style.cursor = p ? "pointer" : ""; } };
  canvas.addEventListener("pointerdown", onDown); canvas.addEventListener("pointerup", onUp); canvas.addEventListener("pointermove", onMove);

  const view = {
    scene, camera,
    onResize(w, h) { aspect = w / h; fitCamera(camera, aspect, { center: new THREE.Vector3(0.12, 0.7, 0.1), halfW: 1.5, halfH: 1.22, dir: new THREE.Vector3(0, 0.5, 1), margin: 1.02 }); },
  };
  return {
    sync,
    activate() { stage.setView(view); sync(); },
    dispose() {
      disposed = true; cancelAnimationFrame(raf);
      canvas.removeEventListener("pointerdown", onDown); canvas.removeEventListener("pointerup", onUp); canvas.removeEventListener("pointermove", onMove);
      canvas.style.cursor = "";
      cardGroups.forEach(g => disposeObject(g)); disposeObject(ground);
      scene.clear();
    },
  };
}
