// Breathing Orb: 3D view. A glass-like orb resting on a wooden stand. The only thing that ever moves
// is the orb's scale, and only while the person has pressed Start in the animated mode. No camera motion.
import { THREE, makeLights, tintObject, ownMaterials, fitCamera, radialTexture, disposeObject } from "./three-kit.js";

const ORB_Y = 0.745;

export function createOrb3D({ stage, lib }) {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 40);
  makeLights(scene, { shadowSize: stage.shadowSize, bounds: 2.6, key: new THREE.Vector3(-2.2, 4.8, 3.2), keyIntensity: 2.0 });

  const ground = new THREE.Mesh(new THREE.PlaneGeometry(16, 12), new THREE.MeshStandardMaterial({ color: "#dcd2ec", roughness: 1 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true;
  ground.userData.ownGeometry = true; ground.material.userData.ownMaterial = true;
  scene.add(ground);

  const stand = lib.get("Orb_Stand"); scene.add(stand);
  const pebbles = lib.get("Orb_Pebbles"); ownMaterials(pebbles); tintObject(pebbles, { Tint_Stone: "#bdb1d6" }); scene.add(pebbles);

  const orb = lib.get("Orb_Sphere", { cast: false });
  ownMaterials(orb);
  orb.position.y = ORB_Y;
  orb.traverse(o => { if (o.isMesh) { const m = o.material; m.transparent = true; m.opacity = 0.9; m.roughness = 0.18; m.emissiveIntensity = 0.55; } });
  scene.add(orb);

  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: radialTexture("rgba(214,200,244,0.75)", "rgba(214,200,244,0)"), transparent: true, depthWrite: false, opacity: 0.55 }));
  glow.position.set(0, ORB_Y, -0.35); glow.scale.setScalar(2.2);
  glow.userData.ownGeometry = false; glow.material.userData.ownMaterial = true;
  scene.add(glow);

  let aspect = 1;
  const view = {
    scene, camera,
    onResize(w, h) {
      aspect = w / h;
      fitCamera(camera, aspect, { center: new THREE.Vector3(0, 0.62, 0), halfW: 1.35, halfH: 1.15, dir: new THREE.Vector3(0, 0.3, 1), margin: 1.05 });
    },
  };
  return {
    activate() { stage.setView(view); },
    setScale(s) {
      orb.scale.setScalar(s);
      glow.scale.setScalar(1.7 + s * 0.8);
      orb.traverse(o => { if (o.isMesh) o.material.emissiveIntensity = 0.28 + (s - 0.74) * 1.3; });
      stage.invalidate();
    },
    dispose() {
      disposeObject(ground); disposeObject(pebbles); disposeObject(orb);
      glow.material.map?.dispose(); glow.material.dispose();
      scene.clear();
    },
  };
}
