// Araç 3B modelleri: Kenney "Car Kit" (CC0, www.kenney.nl) .glb dosyalarını yükler ve oyunun ölçüsüne getirir.
// Modeller public/models/cars/ altında. Yüklenemezse oyun eski kutu arabalarla devam eder.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { reportError } from '../core/errors.js';
import { recolorPalette } from './paletteColors.js';

// Her model için: dosya adı ve boyanın renk paletinde durduğu hücre (sütun 0–15, satır 0–3).
// paint: null → model kendi rengini korur (taksi sarı, polis beyaz).
const MODEL_LIST = {
  sedan:     { file: 'sedan.glb',            paint: [13, 1] },
  hatchback: { file: 'hatchback-sports.glb', paint: [7, 1] },
  taxi:      { file: 'taxi.glb',             paint: null },
  police:    { file: 'police.glb',           paint: null },
  van:       { file: 'van.glb',              paint: [15, 1] },
  pickup:    { file: 'truck.glb',            paint: [7, 1] },
};

const templates = {};      // isim → yüklenmiş model (kopyalanarak kullanılır)
let baseMaterial = null;   // modellerin ortak malzemesi
const paintCache = {};     // "hücre|renk" → o renge boyanmış malzeme

export function carModelsReady() { return !!baseMaterial; }

// Bütün araç modellerini yükler. Hata olursa reddetmez: sadece raporlar, oyun kutu arabalarla açılır.
export async function loadCarModels() {
  const loader = new GLTFLoader();
  const base = import.meta.env.BASE_URL + 'models/cars/';
  try {
    const entries = await Promise.all(Object.entries(MODEL_LIST).map(async ([name, info]) => [name, await loader.loadAsync(base + info.file)]));
    for (const [name, gltf] of entries) {
      const root = gltf.scene;
      root.traverse(o => {
        if (!o.isMesh) return;
        o.castShadow = true;
        if (!baseMaterial) baseMaterial = o.material;
        o.material = baseMaterial;  // hepsi aynı paleti kullanıyor; tek malzeme yeter
      });
      const box = new THREE.Box3().setFromObject(root);
      templates[name] = { root, size: box.getSize(new THREE.Vector3()), min: box.min.clone() };
    }
  } catch (error) {
    reportError('Araç modelleri yüklenemedi, kutu arabalar kullanılacak', error);
    for (const k in templates) delete templates[k];
    baseMaterial = null;
  }
}

// Paletteki boya hücresini istenen renge çevirir (her renk için bir kez yapılır, sonra hatırlanır).
function paintedMaterial(cell, color) {
  if (!cell || !color) return baseMaterial;
  const key = cell.join(",") + "|" + color;
  return paintCache[key] || (paintCache[key] = recolorPalette(baseMaterial, [[cell[0], cell[1], color]]));
}

// Bir aracın modelini kurar: oyunun ölçülerine (uzunluk L, genişlik width) büyütür, istenirse boyar.
// Dönen grup: araç tabanı y=0'da, ön tarafı +z yönünde. userData.top: tavan yüksekliği.
export function buildCarModel(name, { length, width = 1.85, color = null } = {}) {
  const t = templates[name];
  if (!t) return null;
  const model = t.root.clone(true);
  const sx = width / t.size.x, sz = length / t.size.z, sy = (sx + sz) / 2;
  model.scale.set(sx, sy, sz);
  model.position.y = -t.min.y * sy;
  const mat = paintedMaterial(MODEL_LIST[name].paint, color);
  model.traverse(o => { if (o.isMesh) o.material = mat; });
  const g = new THREE.Group();
  g.add(model);
  g.userData.top = t.size.y * sy;
  return g;
}
