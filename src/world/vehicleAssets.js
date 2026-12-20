// Araç 3B modelleri: Kenney "Car Kit" (CC0, www.kenney.nl) .glb dosyalarını yükler ve oyunun ölçüsüne getirir.
// Modeller public/models/cars/ altında. Yüklenemezse oyun eski kutu arabalarla devam eder.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { reportError } from '../core/errors.js';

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
const PALETTE_COLS = 16, PALETTE_ROWS = 4;

const templates = {};      // isim → yüklenmiş model (kopyalanarak kullanılır)
let paletteImage = null;   // ortak renk paleti (colormap.png)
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
        if (!baseMaterial) { baseMaterial = o.material; paletteImage = o.material.map && o.material.map.image; }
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

// Paletteki boya hücresini istenen renge çevirip yeni bir malzeme yapar (her renk için bir kez).
function paintedMaterial(cell, color) {
  if (!cell || !color || !paletteImage) return baseMaterial;
  const key = cell.join(',') + '|' + color;
  if (paintCache[key]) return paintCache[key];
  const img = paletteImage, W = img.width, H = img.height;
  const canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d'); ctx.drawImage(img, 0, 0);
  const cw = W / PALETTE_COLS, chh = H / PALETTE_ROWS, x0 = Math.round(cell[0] * cw), y0 = Math.round(cell[1] * chh);
  const data = ctx.getImageData(x0, y0, Math.round(cw), Math.round(chh));
  const px = data.data, lum = i => .299 * px[i] + .587 * px[i + 1] + .114 * px[i + 2];
  let avg = 0; for (let i = 0; i < px.length; i += 4) avg += lum(i); avg /= px.length / 4;
  const target = new THREE.Color(color);  // sRGB değerleri (0–1)
  // Hücredeki açık-koyu geçişi koru, sadece rengi değiştir
  for (let i = 0; i < px.length; i += 4) {
    const k = lum(i) / avg;
    px[i] = Math.min(255, target.r * 255 * k); px[i + 1] = Math.min(255, target.g * 255 * k); px[i + 2] = Math.min(255, target.b * 255 * k);
  }
  ctx.putImageData(data, x0, y0);
  const tex = new THREE.CanvasTexture(canvas);
  const orig = baseMaterial.map;
  tex.colorSpace = orig.colorSpace; tex.flipY = orig.flipY; tex.magFilter = orig.magFilter; tex.minFilter = orig.minFilter;
  tex.wrapS = orig.wrapS; tex.wrapT = orig.wrapT;
  const mat = baseMaterial.clone(); mat.map = tex;
  return (paintCache[key] = mat);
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
