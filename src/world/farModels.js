// Uzaktaki araba ve hayvanların hafif hâli. Yakından 9-26 ayrı parça olarak çizilen model, uzakta tek parça
// (araçta boya, far ve stop ayrı) çizilir. İşlemci her parçayı ekran kartına ayrı ayrı gönderdiği için
// parça sayısı azalınca oyun hızlanır; uzaktan fark görünmez.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

// Tek malzeme, renkler köşelerde. metalness düşük kalsın: hasar boyası (initVehicle) metalik malzemeleri karartır.
export const farMaterial = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .55, metalness: .15 });

// Bir malzemenin uzaktan görünen ortalama rengi (varsa resminin ortalamasıyla birlikte)
function averageColor(material) {
  const color = material.color ? material.color.clone() : new THREE.Color(1, 1, 1);
  const image = material.map && material.map.image;
  if (!image) return color;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 16;
  const c = canvas.getContext('2d', { willReadFrequently: true });
  c.drawImage(image, 0, 0, 16, 16);
  const d = c.getImageData(0, 0, 16, 16).data, sum = [0, 0, 0];
  let weight = 0;
  for (let i = 0; i < d.length; i += 4) {
    weight += d[i + 3];
    for (let k = 0; k < 3; k++) sum[k] += Math.pow(d[i + k] / 255, 2.2) * d[i + 3];
  }
  return weight ? color.multiply(new THREE.Color(...sum.map(v => v / weight))) : color;
}

// Parçaları (kendi yerleşimleriyle) tek geometride birleştirir
export function mergeForDistance(meshes) {
  const parts = meshes.map(mesh => {
    mesh.updateMatrix();
    const g = new THREE.BufferGeometry(), src = mesh.geometry;
    g.setAttribute('position', src.attributes.position.clone());
    g.setAttribute('normal', src.attributes.normal.clone());
    if (src.index) g.setIndex(src.index.clone());
    const n = src.attributes.position.count, colors = new Float32Array(n * 3);
    const color = averageColor(mesh.material), own = mesh.material.vertexColors && src.attributes.color;
    for (let i = 0; i < n; i++) {
      colors[i * 3] = color.r * (own ? own.getX(i) : 1);
      colors[i * 3 + 1] = color.g * (own ? own.getY(i) : 1);
      colors[i * 3 + 2] = color.b * (own ? own.getZ(i) : 1);
    }
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    const flat = g.index ? g.toNonIndexed() : g;
    flat.applyMatrix4(mesh.matrix);
    return flat;
  });
  return mergeGeometries(parts);
}

// ---------- hayvanlar ----------
const FAR = 22; // bu kadar metreden sonra hafif hâli çizilir (kedi o uzaklıkta birkaç piksel)
const models = new Set(), geometries = {}, at = new THREE.Vector3();
let timer = 0;

// key: aynı renkteki hayvanlar aynı geometriyi paylaşsın diye
export function addFarCopy(group, key) {
  const near = group.children.filter(o => o.isMesh);
  geometries[key] = geometries[key] || mergeForDistance(near);
  const far = new THREE.Mesh(geometries[key], farMaterial);
  far.visible = false;
  group.add(far);
  models.add({ group, near, far, isFar: false, seen: false });
}

export function tickFarModels(dt, x, z) {
  timer -= dt;
  if (timer > 0) return;
  timer = .4;
  for (const m of models) {
    if (!m.group.parent) {
      if (m.seen) models.delete(m);
      continue;
    }
    m.seen = true;
    m.group.getWorldPosition(at);
    const isFar = Math.hypot(at.x - x, at.z - z) > FAR;
    if (isFar === m.isFar) continue;
    m.isFar = isFar;
    m.far.visible = isFar;
    for (const o of m.near) o.visible = !isFar;
  }
}
