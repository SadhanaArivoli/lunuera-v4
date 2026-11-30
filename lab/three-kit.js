// Shared three.js utilities for the Coping Skills Lab: renderer setup, on-demand rendering,
// resizing, model library, tinting, camera fitting and disposal. Uses the vendored local three.js
// only; nothing here talks to the network except fetching the local .glb.
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

export { THREE };

// A soft studio environment (cream sky, lavender floor, two soft boxes) baked once with PMREM so
// glossy stones, brass and the orb get gentle reflections without any external HDR file.
function buildEnvironment(renderer) {
  const env = new THREE.Scene();
  const geo = new THREE.SphereGeometry(20, 24, 16);
  const colors = [];
  const pos = geo.attributes.position;
  const top = new THREE.Color("#fff6e8"), bottom = new THREE.Color("#b9aad3");
  for (let i = 0; i < pos.count; i++) {
    const t = (pos.getY(i) / 20 + 1) / 2;
    const c = bottom.clone().lerp(top, Math.pow(t, 0.8));
    colors.push(c.r, c.g, c.b);
  }
  geo.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  env.add(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
  const box = (x, y, z, w, h, int) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color("#fff2dc").multiplyScalar(int), side: THREE.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); env.add(m);
  };
  box(-8, 9, 7, 9, 6, 3.2); box(9, 5, -4, 6, 5, 1.6);
  const pm = new THREE.PMREMGenerator(renderer);
  const rt = pm.fromScene(env, 0.04);
  pm.dispose();
  geo.dispose();
  return rt;
}

/**
 * One renderer shared by every station. Rendering is event-driven: a frame is drawn only after
 * invalidate(), or while something asks for continuous frames (update() returning true or
 * setAnimating(true)). When nothing moves, nothing renders.
 */
export function createStage(host, { onContextLost } = {}) {
  const canvas = document.createElement("canvas");
  canvas.className = "lab-canvas";
  host.prepend(canvas);
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "default" });
  } catch (err) {
    canvas.remove();
    throw err;
  }
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping || THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.94;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const small = Math.min(window.innerWidth, window.innerHeight) < 700;
  const maxDpr = small ? 1.5 : 2;               // pixel-ratio budget
  const shadowSize = small ? 1024 : 2048;
  const envTarget = buildEnvironment(renderer);

  let view = null, raf = 0, last = 0, dirty = true, animating = false, disposed = false;
  const size = { w: 0, h: 0 };

  function resize() {
    if (disposed) return;
    const w = host.clientWidth, hh = host.clientHeight;
    if (!w || !hh) return;
    if (w === size.w && hh === size.h) return;
    size.w = w; size.h = hh;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
    renderer.setSize(w, hh, false);
    view?.onResize?.(w, hh);
    invalidate();
  }
  const ro = new ResizeObserver(resize);
  ro.observe(host);

  function frame(now) {
    raf = 0;
    if (disposed) return;
    const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016);
    last = now;
    let keep = false;
    if (view?.update) keep = !!view.update(dt, now / 1000);
    if (view && (dirty || animating || keep)) {
      renderer.render(view.scene, view.camera);
      dirty = false;
    }
    if (animating || keep) schedule(); else last = 0;
  }
  function schedule() { if (!raf && !disposed) raf = requestAnimationFrame(frame); }
  function invalidate() { dirty = true; schedule(); }

  canvas.addEventListener("webglcontextlost", e => { e.preventDefault(); onContextLost?.(); });
  canvas.addEventListener("webglcontextrestored", () => invalidate());

  return {
    renderer, canvas, size, shadowSize, envTarget,
    setView(v) {
      view = v;
      if (v?.scene && !v.scene.environment) { v.scene.environment = envTarget.texture; v.scene.environmentIntensity = 0.5; }
      resize();
      if (size.w) v?.onResize?.(size.w, size.h);
      invalidate();
    },
    getView: () => view,
    invalidate,
    setAnimating(b) { animating = !!b; if (animating) schedule(); },
    render() { if (view) { renderer.render(view.scene, view.camera); dirty = false; } },
    dispose() {
      disposed = true;
      if (raf) cancelAnimationFrame(raf);
      ro.disconnect();
      envTarget.dispose();
      renderer.dispose();
      if (!renderer.getContext().isContextLost()) renderer.forceContextLoss();   // free the GPU context right away (browsers cap how many exist)
      canvas.remove();
    },
  };
}

// ---- model library ---------------------------------------------------------------------------------
export async function loadLibrary(url) {
  const gltf = await new GLTFLoader().loadAsync(url);
  const nodes = new Map();
  gltf.scene.children.forEach(n => nodes.set(n.name, n));
  const lib = {
    has: name => nodes.has(name),
    names: () => [...nodes.keys()],
    /** A fresh copy of a part with identity transform. Geometry and textures are shared with the library. */
    get(name, { cast = true, receive = true } = {}) {
      const src = nodes.get(name);
      if (!src) throw new Error(`Model part missing: ${name}`);
      const clone = src.clone(true);
      clone.position.set(0, 0, 0); clone.rotation.set(0, 0, 0); clone.scale.set(1, 1, 1);
      clone.traverse(o => { if (o.isMesh) { o.castShadow = cast; o.receiveShadow = receive; } });
      return clone;
    },
    dispose() {
      gltf.scene.traverse(o => {
        if (!o.isMesh) return;
        o.geometry?.dispose();
        (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => {
          Object.values(m).forEach(v => { if (v && v.isTexture) v.dispose(); });
          m.dispose();
        });
      });
    },
  };
  return lib;
}

/**
 * Recolour the "Tint_*" materials of a cloned part. `map` is { Tint_Stone: "#aabbcc", ... }.
 * Materials are cloned once per object so tinting one item never changes another.
 */
export function tintObject(root, map, { roughness } = {}) {
  root.traverse(o => {
    if (!o.isMesh) return;
    const list = Array.isArray(o.material) ? o.material : [o.material];
    const out = list.map(m => {
      const hex = map[m.name] || (m.name.startsWith("Tint_") ? map["*"] : null);
      if (!hex) return m;
      const c = m.userData.__own ? m : m.clone();
      c.userData.__own = true;
      c.color.set(hex);
      if (roughness != null && m.name === (map.__rough || "Tint_Stone")) c.roughness = roughness;
      return c;
    });
    o.material = Array.isArray(o.material) ? out : out[0];
  });
  return root;
}

export function setEmissive(root, hex, intensity) {
  root.traverse(o => {
    if (!o.isMesh) return;
    (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => {
      if (!m.userData.__own || !m.emissive) return;
      m.emissive.set(hex); m.emissiveIntensity = intensity;
    });
  });
}

// Make this part's materials safe to emit-highlight (own copies), used for hover/selection feedback.
export function ownMaterials(root) {
  root.traverse(o => {
    if (!o.isMesh) return;
    const list = Array.isArray(o.material) ? o.material : [o.material];
    const out = list.map(m => {
      if (m.userData.__own) return m;
      const c = m.clone(); c.userData.__own = true; return c;
    });
    o.material = Array.isArray(o.material) ? out : out[0];
  });
  return root;
}

/** Position a perspective camera so a rectangle of half extents (halfW × halfH) around `center` fills the view. */
export function fitCamera(camera, aspect, { center, halfW, halfH, dir, margin = 1.1 }) {
  const t = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  const d = Math.max(halfH / t, halfW / (t * aspect)) * margin;
  const v = dir.clone().normalize().multiplyScalar(d);
  camera.position.copy(center).add(v);
  camera.aspect = aspect;
  camera.lookAt(center);
  camera.updateProjectionMatrix();
}

export function makeLights(scene, { shadowSize = 2048, bounds = 4, key = new THREE.Vector3(-3.2, 6, 3.4), keyIntensity = 2.1 } = {}) {
  scene.add(new THREE.HemisphereLight(0xfff3e4, 0xcdbfe3, 0.8));
  const sun = new THREE.DirectionalLight(0xfff0dc, keyIntensity);
  sun.position.copy(key);
  sun.castShadow = true;
  sun.shadow.mapSize.set(shadowSize, shadowSize);
  const c = sun.shadow.camera;
  c.left = -bounds; c.right = bounds; c.top = bounds; c.bottom = -bounds; c.near = 0.5; c.far = 22;
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02; sun.shadow.radius = 5;
  scene.add(sun);
  const fill = new THREE.DirectionalLight(0xdcd4f0, 0.55);
  fill.position.set(4, 3, -2);
  scene.add(fill);
  return { sun, fill };
}

export function disposeObject(root) {
  root.traverse(o => {
    if (o.isMesh) {
      if (o.userData.ownGeometry) o.geometry.dispose();
      (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { if (m.userData.__own || m.userData.ownMaterial) m.dispose(); });
    }
  });
}

export function ndcFromEvent(canvas, e) {
  const r = canvas.getBoundingClientRect();
  return new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
}

export function ownerOf(obj, tag = "labId") {
  for (let o = obj; o; o = o.parent) if (o.userData && o.userData[tag] != null) return o;
  return null;
}

export function radialTexture(inner = "rgba(255,255,255,0.9)", outer = "rgba(255,255,255,0)") {
  const c = document.createElement("canvas"); c.width = c.height = 128;
  const x = c.getContext("2d"), g = x.createRadialGradient(64, 64, 4, 64, 64, 62);
  g.addColorStop(0, inner); g.addColorStop(1, outer);
  x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
