// Araçların ve insanların tam altındaki yumuşak koyuluk. Gerçekte altları hep karanlıktır; bu olmayınca
// yerin üstünde yüzüyor gibi dururlar. Hepsi tek seferde çizilir, telefonda (gölge kapalıyken) da görünür.
import * as THREE from 'three';
import { scene } from '../core/renderer.js';
import { aiCars, npcs, parkedCars, pedestrians, player } from '../core/state.js';
import { canvasTexture, makeCanvas } from './textures.js';

const MAX = 90, REACH = 45; // en çok kaç tane, oyuncudan kaç metreye kadar

const texture = canvasTexture(makeCanvas(64, 64, (c, w, h) => {
  const img = c.createImageData(w, h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      // köşeleri yuvarlak dikdörtgen: hem araba hem insan için
      const dx = Math.abs(x - w / 2 + .5) / (w / 2), dy = Math.abs(y - h / 2 + .5) / (h / 2);
      const d = Math.pow(dx ** 3 + dy ** 3, 1 / 3);
      const k = Math.max(0, Math.min(1, (1 - d) / .55)), i = (y * w + x) * 4;
      img.data[i + 3] = Math.round(255 * k * k * (3 - 2 * k));
    }
  }
  c.putImageData(img, 0, 0);
}));
const mesh = new THREE.InstancedMesh(
  new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
  new THREE.MeshBasicMaterial({ map: texture, color: 0x000000, transparent: true, opacity: .62, depthWrite: false }),
  MAX
);
mesh.frustumCulled = false;
mesh.userData.noCull = true; // hep oyuncunun çevresinde (distanceCulling.js)
mesh.renderOrder = 1;
mesh.count = 0;
scene.add(mesh);

const at = new THREE.Object3D();
function put(m, w, l, h) {
  if (mesh.count >= MAX || !m || !m.visible || m.parent !== scene) return;
  if (Math.hypot(m.position.x - player.x, m.position.z - player.z) > REACH) return;
  at.position.set(m.position.x, m.position.y + .02, m.position.z);
  at.rotation.set(0, h, 0);
  at.scale.set(w, 1, l);
  at.updateMatrix();
  mesh.setMatrixAt(mesh.count++, at.matrix);
}

export function groundShadowsTick() {
  mesh.count = 0;
  const vehicles = player.car && !parkedCars.includes(player.car) ? [player.car] : [];
  for (const list of [vehicles, parkedCars, aiCars]) {
    for (const c of list) {
      const u = c.m && c.m.userData;
      if (u) put(c.m, (u.W || 1.8) * 1.2, (u.L || 4.3) * 1.08, c.m.rotation.y);
    }
  }
  if (!player.car) put(player.m, .95, .95, 0);
  for (const id in npcs) put(npcs[id].m, .95, .95, 0);
  for (const p of pedestrians) if (!p.sit && p.m && p.m.position.y < .5) put(p.m, .95, .95, 0);
  mesh.instanceMatrix.needsUpdate = true;
}
