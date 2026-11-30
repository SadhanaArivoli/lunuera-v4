// Grounding Garden: 3D view. Renders the shared Garden model with the Blender parts. All input
// (mouse, touch, pen) is pointer events on the canvas; the keyboard path lives in garden.js and
// works identically for the 3D view and the simple view.
import { THREE, makeLights, tintObject, ownMaterials, setEmissive, fitCamera, ndcFromEvent, ownerOf, disposeObject } from "./three-kit.js";
import { TYPES, BED, DEFAULT_TINTS, colorHex, finishRoughness, PIECE_SCALE } from "./garden-model.js";

const PRESETS = {
  angled: new THREE.Vector3(0, 0.82, 0.58),
  above: new THREE.Vector3(0, 1, 0.1),
};

export function createGarden3D({ garden, stage, lib, getReduced }) {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 80);
  makeLights(scene, { shadowSize: stage.shadowSize, bounds: 3.0, key: new THREE.Vector3(-2.4, 6.2, 3.4), keyIntensity: 2.2 });

  const ground = new THREE.Mesh(new THREE.PlaneGeometry(24, 18), new THREE.MeshStandardMaterial({ color: "#e0d7ee", roughness: 1 }));
  ground.rotation.x = -Math.PI / 2; ground.position.y = -0.12; ground.receiveShadow = true;
  ground.userData.ownGeometry = true; ground.material.userData.ownMaterial = true;
  scene.add(ground);

  const bed = lib.get("Garden_Bed");
  scene.add(bed);

  const ring = new THREE.Mesh(new THREE.RingGeometry(0.86, 1, 56).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#7b68a8", transparent: true, opacity: 0.9, depthWrite: false }));
  ring.position.y = 0.014; ring.visible = false; ring.renderOrder = 5;
  ring.userData.ownGeometry = true; ring.material.userData.ownMaterial = true;
  scene.add(ring);

  const groups = new Map();            // item id -> THREE.Group
  let preset = "angled", hoverId = null, dragging = null, tapStart = null, disposed = false;
  const ray = new THREE.Raycaster();
  const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const canvas = stage.canvas;
  let aspect = 1;

  function fit() {
    const wide = preset === "above";
    fitCamera(camera, aspect, {
      center: new THREE.Vector3(0, -0.05, wide ? 0 : 0.12), halfW: BED.w / 2 + 0.28, halfH: BED.d / 2 + (wide ? 0.28 : 0.5),
      dir: PRESETS[preset], margin: 1.06,
    });
  }

  function buildGroup(item) {
    const g = new THREE.Group();
    g.userData.labId = item.id;
    const t = TYPES[item.type];
    const part = lib.get(t.node);
    ownMaterials(part);
    const tint = { ...DEFAULT_TINTS, [t.tint]: colorHex(item.type, item.color), __rough: t.tint };
    tintObject(part, tint, { roughness: t.finish ? finishRoughness(item.finish) : undefined });
    part.scale.setScalar(PIECE_SCALE);
    g.add(part);
    g.userData.style = `${item.color}|${item.finish}`;
    g.userData.part = part;
    return g;
  }

  function place(g, item) {
    g.position.set(item.x, 0, item.z);
    g.rotation.y = -THREE.MathUtils.degToRad(item.rot);
  }

  function paintStates() {
    for (const [id, g] of groups) {
      const sel = garden.selectedId === id, hov = hoverId === id;
      setEmissive(g.userData.part, "#ffffff", sel ? 0.1 : hov ? 0.16 : 0);
    }
    const s = garden.selected;
    ring.visible = !!s;
    if (s) {
      const r = TYPES[s.type].r * 1.18 + 0.1;
      ring.position.set(s.x, 0.014, s.z); ring.scale.set(r, 1, r);
    }
  }

  function sync() {
    if (disposed) return;
    const live = new Set(garden.items.map(i => i.id));
    for (const [id, g] of groups) if (!live.has(id)) { scene.remove(g); disposeObject(g); groups.delete(id); }
    for (const item of garden.items) {
      let g = groups.get(item.id);
      const style = `${item.color}|${item.finish}`;
      if (g && g.userData.style !== style) { scene.remove(g); disposeObject(g); groups.delete(item.id); g = null; }
      if (!g) { g = buildGroup(item); groups.set(item.id, g); scene.add(g); }
      place(g, item);
    }
    paintStates();
    stage.invalidate();
  }

  function pick(e) {
    ray.setFromCamera(ndcFromEvent(canvas, e), camera);
    const hit = ray.intersectObjects([...groups.values()], true)[0];
    return hit ? ownerOf(hit.object).userData.labId : null;
  }
  function ground3(e) {
    ray.setFromCamera(ndcFromEvent(canvas, e), camera);
    const p = new THREE.Vector3();
    return ray.ray.intersectPlane(plane, p) ? p : null;
  }

  function onDown(e) {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    canvas.focus({ preventScroll: true });
    const id = pick(e);
    if (id != null) {
      garden.select(id);
      const it = garden.get(id), p = ground3(e);
      if (it && p) {
        dragging = { id, dx: it.x - p.x, dz: it.z - p.z, moved: false, pointerId: e.pointerId };
        try { canvas.setPointerCapture(e.pointerId); } catch {}
        canvas.classList.add("is-grabbing");
      }
    } else if (garden.selected) {
      tapStart = { x: e.clientX, y: e.clientY, id: garden.selectedId };
    }
  }
  function onMove(e) {
    if (dragging && e.pointerId === dragging.pointerId) {
      const p = ground3(e);
      if (!p) return;
      const it = garden.get(dragging.id);
      if (!it) return;
      const nx = p.x + dragging.dx, nz = p.z + dragging.dz;
      if (!dragging.moved && Math.hypot(nx - it.x, nz - it.z) > 0.01) { garden.pushUndo(); dragging.moved = true; }
      if (dragging.moved) garden.moveTo(dragging.id, nx, nz, { commit: false });
      return;
    }
    if (e.pointerType === "mouse" && !tapStart) {
      if (hoverRaf) return;
      const ev = { clientX: e.clientX, clientY: e.clientY };
      hoverRaf = requestAnimationFrame(() => {
        hoverRaf = 0;
        if (disposed) return;
        const id = pick(ev);
        if (id !== hoverId) { hoverId = id; canvas.style.cursor = id != null ? "grab" : ""; paintStates(); stage.invalidate(); }
      });
    }
  }
  let hoverRaf = 0;
  function onUp(e) {
    if (dragging && e.pointerId === dragging.pointerId) {
      const d = dragging; dragging = null;
      canvas.classList.remove("is-grabbing");
      try { canvas.releasePointerCapture(e.pointerId); } catch {}
      api.onDragEnd?.(d.id, d.moved);
      return;
    }
    if (tapStart) {
      const t = tapStart; tapStart = null;
      if (Math.hypot(e.clientX - t.x, e.clientY - t.y) < 8 && t.id === garden.selectedId) {
        const p = ground3(e);
        if (p) {
          const it = garden.get(t.id);
          if (it && garden.moveTo(t.id, p.x, p.z)) api.onTapPlace?.(t.id);
        }
      }
    }
  }
  function onLeave() { if (hoverId != null && !dragging) { hoverId = null; canvas.style.cursor = ""; paintStates(); stage.invalidate(); } }

  canvas.addEventListener("pointerdown", onDown);
  canvas.addEventListener("pointermove", onMove);
  canvas.addEventListener("pointerup", onUp);
  canvas.addEventListener("pointercancel", onUp);
  canvas.addEventListener("pointerleave", onLeave);

  const view = {
    scene, camera,
    onResize(w, hh) { aspect = w / hh; fit(); },
  };

  const api = {
    scene, camera, view,
    activate() { stage.setView(view); sync(); },
    sync,
    setPreset(p) { preset = p; fit(); stage.invalidate(); },
    getPreset: () => preset,
    dispose() {
      disposed = true;
      cancelAnimationFrame(hoverRaf);
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointercancel", onUp);
      canvas.removeEventListener("pointerleave", onLeave);
      canvas.style.cursor = ""; canvas.classList.remove("is-grabbing");
      groups.forEach(g => { scene.remove(g); disposeObject(g); });
      groups.clear();
      disposeObject(ground); disposeObject(ring); disposeObject(bed);
      scene.clear();
    },
    onDragEnd: null, onTapPlace: null,
  };
  return api;
}
