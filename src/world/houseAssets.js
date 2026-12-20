// Müstakil ev 3B modelleri: Kenney "City Kit (Suburban)" (CC0, www.kenney.nl).
// Bahçeli evlerin kutu duvarları ve çatısı yerine bu modeller konur. Modeller public/models/houses/ altında.
// Hız için: evler bölgelere ayrılıp her bölgede aynı renkteki evler tek parça (tek çizim) olarak birleştirilir.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { reportError } from '../core/errors.js';
import { scene } from '../core/renderer.js';
import { recolorPalette } from './paletteColors.js';

const HOUSE_FILES = ['b', 'd', 'e', 'f', 'n', 'o', 's', 'u'].map(k => `building-type-${k}.glb`);
// Paletteki hücreler (sütun, satır): çatı ve duvar
const ROOF_CELL = [1, 1], WALL_CELL = [1, 2];
// Renk takımları: kiremit çatı + açık renk duvar
const COLOR_SETS = [
  ['#b0603f', '#f1e7d4'],
  ['#a4513a', '#e8d5b5'],
  ['#8e4a35', '#f4efe3'],
  ['#9c5a3c', '#e9d8c2'],
];
const CHUNK = 120;  // birleştirme bölgesinin kenarı (metre)

const houseTemplates = [];   // { geometry, size, min }
let houseMaterials = null;   // renk takımı başına bir malzeme

export function houseModelsReady() { return !!houseMaterials; }

export async function loadHouseModels() {
  const loader = new GLTFLoader();
  const base = import.meta.env.BASE_URL + 'models/houses/';
  try {
    const gltfs = await Promise.all(HOUSE_FILES.map(f => loader.loadAsync(base + f)));
    let baseMaterial = null;
    for (const gltf of gltfs) {
      gltf.scene.updateMatrixWorld(true);
      const parts = [];
      gltf.scene.traverse(o => {
        if (!o.isMesh) return;
        baseMaterial = baseMaterial || o.material;
        parts.push(o.geometry.clone().applyMatrix4(o.matrixWorld));
      });
      const geometry = parts.length > 1 ? mergeGeometries(parts) : parts[0];
      geometry.computeBoundingBox();
      const box = geometry.boundingBox;
      houseTemplates.push({ geometry, size: box.getSize(new THREE.Vector3()), min: box.min.clone() });
    }
    houseMaterials = COLOR_SETS.map(([roof, wall]) => recolorPalette(baseMaterial, [[...ROOF_CELL, roof], [...WALL_CELL, wall]]));
  } catch (error) {
    reportError('Ev modelleri yüklenemedi, kutu evler kullanılacak', error);
    houseTemplates.length = 0;
    houseMaterials = null;
  }
}

// Konuma göre hep aynı sonucu veren basit sayı (her açılışta aynı ev aynı yerde olsun)
function spotHash(x, z) { let h = Math.floor(x * 73.1) * 92821 ^ Math.floor(z * 51.7) * 68917; h = (h ^ (h >>> 13)) * 1274126177; return (h ^ (h >>> 16)) >>> 0; }

// spots: [{ x0, x1, z0, z1, front: { nx, nz }, box }] — her ev arsası, sokağa bakan yönü ve çarpışma kutusu.
// Model arsadan biraz küçük olabilir; çarpışma kutusu modelin gerçek boyutuna daraltılır (görünmez duvar olmasın).
export function placeHouseModels(spots) {
  if (!houseModelsReady() || !spots.length) return;
  const groups = new Map();  // "renk|bölge" → geometri listesi
  const matrix = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
  for (const s of spots) {
    const h = spotHash((s.x0 + s.x1) / 2, (s.z0 + s.z1) / 2);
    const t = houseTemplates[h % houseTemplates.length];
    const colorSet = (h >>> 8) % houseMaterials.length;
    // Model sokağa baksın (modelin önü +z yönünde)
    const angle = Math.atan2(s.front.nx, s.front.nz);
    const turned = Math.abs(Math.sin(angle)) > .5;  // 90° dönünce en ve boy yer değiştirir
    const W = s.x1 - s.x0, D = s.z1 - s.z0;
    const scale = Math.min((turned ? D : W) / t.size.x, (turned ? W : D) / t.size.z);
    const cx = (s.x0 + s.x1) / 2, cz = (s.z0 + s.z1) / 2;
    // Modelin merkezini arsanın merkezine getir
    const mx = (t.min.x + t.size.x / 2) * scale, mz = (t.min.z + t.size.z / 2) * scale;
    const c = Math.cos(angle), sn = Math.sin(angle);
    q.setFromAxisAngle(up, angle);
    matrix.compose(new THREE.Vector3(cx - (mx * c + mz * sn), -t.min.y * scale, cz - (-mx * sn + mz * c)), q, new THREE.Vector3(scale, scale, scale));
    if (s.box) {
      const hx = (turned ? t.size.z : t.size.x) * scale / 2, hz = (turned ? t.size.x : t.size.z) * scale / 2;
      Object.assign(s.box, { x0: cx - hx, x1: cx + hx, z0: cz - hz, z1: cz + hz, h: t.size.y * scale });
    }
    const key = colorSet + '|' + Math.floor(cx / CHUNK) + ',' + Math.floor(cz / CHUNK);
    if (!groups.has(key)) groups.set(key, { colorSet, parts: [] });
    groups.get(key).parts.push(t.geometry.clone().applyMatrix4(matrix));
  }
  for (const { colorSet, parts } of groups.values()) {
    const mesh = new THREE.Mesh(mergeGeometries(parts), houseMaterials[colorSet]);
    mesh.castShadow = true; mesh.receiveShadow = true;
    scene.add(mesh);
    parts.forEach(p => p.dispose());
  }
}
