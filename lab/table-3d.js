// Sensory Table: 3D view of the shared TableModel. Pointer drag either moves an object (Move mode)
// or turns it in place (Turn mode). Animation only runs while the controller says an object has
// been set to move; otherwise the scene is static and nothing renders.
import { THREE, makeLights, tintObject, ownMaterials, setEmissive, fitCamera, ndcFromEvent, ownerOf, disposeObject } from "./three-kit.js";
import { KINDS, MAT, TRAY, TABLE_Y, CUP_Y, colorHex, TILT_MAX } from "./table-model.js";

export function createTable3D({ model, stage, lib, getMode, canFlick }) {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 80);
  makeLights(scene, { shadowSize: stage.shadowSize, bounds: 3.0, key: new THREE.Vector3(-2.4, 6.2, 3.4), keyIntensity: 2.2 });

  const ground = new THREE.Mesh(new THREE.PlaneGeometry(24, 18), new THREE.MeshStandardMaterial({ color: "#e9dfef", roughness: 1 }));
  ground.rotation.x = -Math.PI / 2; ground.position.y = -0.14; ground.receiveShadow = true;
  ground.userData.ownGeometry = true; ground.material.userData.ownMaterial = true;
  scene.add(ground);
  scene.add(lib.get("Sens_Table"));
  const tray = lib.get("Sens_Tray"); tray.position.set(TRAY.x, TABLE_Y - 0.002, TRAY.z); scene.add(tray);

  const ring = new THREE.Mesh(new THREE.RingGeometry(0.86, 1, 56).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#7b68a8", transparent: true, opacity: 0.9, depthWrite: false }));
  ring.visible = false; ring.renderOrder = 5;
  ring.userData.ownGeometry = true; ring.material.userData.ownMaterial = true;
  scene.add(ring);

  const groups = new Map();
  let offsets = new Map(), hoverId = null, dragging = null, tapStart = null, aspect = 1, disposed = false, hoverRaf = 0;
  const ray = new THREE.Raycaster();
  const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -TABLE_Y);
  const canvas = stage.canvas;

  function build(it) {
    const g = new THREE.Group(); g.userData.labId = it.id;
    const k = KINDS[it.kind];
    const part = lib.get(k.node); ownMaterials(part);
    tintObject(part, k.tint === "*" ? { "*": colorHex(it.color) } : { [k.tint]: colorHex(it.color) });
    g.add(part); g.userData.part = part; g.userData.color = it.color;
    return g;
  }
  function place(g, it) {
    const off = offsets.get(it.id) || { yaw: 0, roll: 0, bob: 0 };
    const base = it.slot != null ? CUP_Y : TABLE_Y + 0.004;
    g.position.set(it.x, base + off.bob, it.z);
    g.rotation.set(THREE.MathUtils.degToRad(it.tilt), -THREE.MathUtils.degToRad(it.rot + off.yaw), THREE.MathUtils.degToRad(off.roll), "YXZ");
  }
  function paint() {
    for (const [id, g] of groups) setEmissive(g.userData.part, "#ffffff", model.selectedId === id ? 0.1 : hoverId === id ? 0.16 : 0);
    const s = model.selected;
    ring.visible = !!s;
    if (s) { const r = KINDS[s.kind].r * 1.3 + 0.06; ring.position.set(s.x, (s.slot != null ? CUP_Y : TABLE_Y) + 0.012, s.z); ring.scale.set(r, 1, r); }
  }
  function sync(offs) {
    if (disposed) return;
    if (offs) offsets = offs;
    const live = new Set(model.items.map(i => i.id));
    for (const [id, g] of groups) if (!live.has(id)) { scene.remove(g); disposeObject(g); groups.delete(id); }
    for (const it of model.items) {
      let g = groups.get(it.id);
      if (g && g.userData.color !== it.color) { scene.remove(g); disposeObject(g); groups.delete(it.id); g = null; }
      if (!g) { g = build(it); groups.set(it.id, g); scene.add(g); }
      place(g, it);
    }
    paint(); stage.invalidate();
  }

  const pick = e => { ray.setFromCamera(ndcFromEvent(canvas, e), camera); const hit = ray.intersectObjects([...groups.values()], true)[0]; return hit ? ownerOf(hit.object).userData.labId : null; };
  const onTable = e => { ray.setFromCamera(ndcFromEvent(canvas, e), camera); const p = new THREE.Vector3(); return ray.ray.intersectPlane(plane, p) ? p : null; };

  function onDown(e) {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    canvas.focus({ preventScroll: true });
    const id = pick(e);
    if (id != null) {
      model.select(id);
      const it = model.get(id), p = onTable(e);
      dragging = { id, dx: it.x - (p?.x ?? it.x), dz: it.z - (p?.z ?? it.z), sx: e.clientX, sy: e.clientY, lx: e.clientX, ly: e.clientY, lt: performance.now(), vel: 0, moved: false, pointerId: e.pointerId, mode: getMode() };
      try { canvas.setPointerCapture(e.pointerId); } catch {} canvas.classList.add("is-grabbing");
      api.onGrab?.(id);
    } else if (model.selected && getMode() === "move") tapStart = { x: e.clientX, y: e.clientY, id: model.selectedId };
  }
  function onMove(e) {
    if (dragging && e.pointerId === dragging.pointerId) {
      const it = model.get(dragging.id); if (!it) return;
      if (dragging.mode === "turn") {
        const now = performance.now(), dxp = e.clientX - dragging.lx, dt = Math.max(1, now - dragging.lt);
        dragging.vel = 0.7 * dragging.vel + 0.3 * (dxp * 0.6 / dt) * 1000;
        dragging.lx = e.clientX; dragging.lt = now;
        const dyp = e.clientY - dragging.ly; dragging.ly = e.clientY;
        it.rot = (((it.rot + dxp * 0.6) % 360) + 360) % 360;
        it.tilt = Math.max(-TILT_MAX, Math.min(TILT_MAX, it.tilt + dyp * 0.3));
        dragging.moved = true; api.onTurning?.(it); sync(); return;
      }
      const p = onTable(e); if (!p) return;
      dragging.moved = true;
      model.moveTo(dragging.id, p.x + dragging.dx, p.z + dragging.dz, { commit: false });
      return;
    }
    if (e.pointerType === "mouse" && !tapStart && !hoverRaf) {
      const ev = { clientX: e.clientX, clientY: e.clientY };
      hoverRaf = requestAnimationFrame(() => { hoverRaf = 0; if (disposed) return; const id = pick(ev); if (id !== hoverId) { hoverId = id; canvas.style.cursor = id != null ? (getMode() === "turn" ? "ew-resize" : "grab") : ""; paint(); stage.invalidate(); } });
    }
  }
  function onUp(e) {
    if (dragging && e.pointerId === dragging.pointerId) {
      const d = dragging; dragging = null;
      canvas.classList.remove("is-grabbing");
      try { canvas.releasePointerCapture(e.pointerId); } catch {}
      const it = model.get(d.id);
      if (it && d.moved && d.mode === "move") model.moveTo(d.id, it.x, it.z, { commit: true });
      if (it && d.mode === "turn" && d.moved && canFlick() && Math.abs(d.vel) > 80 && KINDS[it.kind].anim) api.onFlick?.(d.id, Math.max(-900, Math.min(900, d.vel)));
      else if (it && d.mode === "turn" && d.moved) api.onTurned?.(d.id);
      api.onDragEnd?.(d.id, d.moved, d.mode);
      return;
    }
    if (tapStart) {
      const t = tapStart; tapStart = null;
      if (Math.hypot(e.clientX - t.x, e.clientY - t.y) < 8 && t.id === model.selectedId) { const p = onTable(e); if (p && model.moveTo(t.id, p.x, p.z)) api.onTapPlace?.(t.id); }
    }
  }
  const onLeave = () => { if (hoverId != null && !dragging) { hoverId = null; canvas.style.cursor = ""; paint(); stage.invalidate(); } };
  canvas.addEventListener("pointerdown", onDown); canvas.addEventListener("pointermove", onMove);
  canvas.addEventListener("pointerup", onUp); canvas.addEventListener("pointercancel", onUp); canvas.addEventListener("pointerleave", onLeave);

  const view = {
    scene, camera,
    onResize(w, h) { aspect = w / h; fitCamera(camera, aspect, { center: new THREE.Vector3(0, -0.02, 0.1), halfW: 2.05, halfH: MAT.d / 2 + 0.6, dir: new THREE.Vector3(0, 0.8, 0.6), margin: 1.04 }); },
  };
  const api = {
    sync, onDragEnd: null, onTapPlace: null, onFlick: null, onGrab: null, onTurning: null, onTurned: null,
    activate() { stage.setView(view); sync(); },
    dispose() {
      disposed = true; cancelAnimationFrame(hoverRaf);
      canvas.removeEventListener("pointerdown", onDown); canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerup", onUp); canvas.removeEventListener("pointercancel", onUp); canvas.removeEventListener("pointerleave", onLeave);
      canvas.style.cursor = ""; canvas.classList.remove("is-grabbing");
      groups.forEach(g => { scene.remove(g); disposeObject(g); }); groups.clear();
      disposeObject(ground); disposeObject(ring); scene.clear();
    },
  };
  return api;
}
