// Dükkân önleri: bakkal/market önünde meyve-sebze kasaları, kahvehane/kafe/lokanta önünde masa ve tabureler,
// diğer bazı dükkânların önünde ayaklı tabela. Hareket etmez; hepsi tek parça halinde birleştirilip çizilir.
// Seçimler dükkânın konumundan üretilen kendi zarımızla yapılır (şehrin ortak zarı değişmesin diye).
import * as THREE from 'three';
import { linearColor } from '../core/utils.js';
import { GeometryBuilder } from './geometry.js';
import { makeRng } from './apartmentFacades.js';
import { frontBox } from './apartmentDetails.js';
import { addSplitByArea } from './chunkedInstances.js';

// shopFronts: [{ s: dükkân, f: ön cephe, x0, x1, z0, z1, w: vitrin genişliği }]
export function buildShopFrontProps(scene, shopFronts) {
  const g = new GeometryBuilder();
  const wood = linearColor('#9a6a3e'), darkWood = linearColor('#6b4a2c'), metal = linearColor('#3a3d40');
  const produce = ['#c0392b', '#e67e22', '#f1c40f', '#5d8a3a', '#8e44ad', '#d35400', '#7fb03a'];
  for (const { s: S, f, x0, x1, z0, z1, w } of shopFronts) {
    const rng = makeRng(Math.round(f.x * 10) * 73856093 ^ Math.round(f.z * 10) * 19349663 ^ 0x5bd1e995);
    const along = f.nz ? f.x : f.z;
    const box = (s0, s1, y0, y1, d0, d1, col) => frontBox(g, f, x0, x1, z0, z1, Math.min(s0, s1), Math.max(s0, s1), y0, y1, d0, d1, col);
    const edge = w / 2 - 0.9; // vitrinin kenarına yakın, kapının önünü kapatmasın
    if (S.type === 'bakkal' || S.type === 'market') {
      // iki yanda alçak tezgâh, üstünde 3 kasa
      for (const side of [-1, 1]) {
        const c = along + side * (edge - 0.3);
        box(c - 0.75, c + 0.75, 0.16, 0.5, 0.3, 1.0, darkWood);
        for (let k = 0; k < 3; k++) {
          const cs = c - 0.75 + k * 0.5 + 0.02;
          box(cs, cs + 0.46, 0.5, 0.74, 0.32, 0.98, wood);
          box(cs + 0.03, cs + 0.43, 0.74, 0.8, 0.35, 0.95, linearColor(rng.pick(produce)));
        }
      }
    } else if (S.type === 'kahve' || S.type === 'kafe' || S.type === 'restoran') {
      // iki küçük masa, her birinin iki yanında alçak tabure
      for (const side of [-1, 1]) {
        const c = along + side * edge;
        box(c - 0.03, c + 0.03, 0.16, 0.86, 0.97, 1.03, metal);
        box(c - 0.35, c + 0.35, 0.86, 0.9, 0.65, 1.35, side < 0 ? linearColor('#e8e4da') : linearColor('#d9cfb8'));
        for (const t of [-0.6, 0.6]) {
          box(c + t - 0.15, c + t + 0.15, 0.16, 0.5, 0.85, 1.15, linearColor(rng.pick(['#7a3b2e', '#2e4a7a', '#4a6a3a', '#6b4a2c'])));
        }
      }
    } else if (rng() < 0.6) {
      // ayaklı tabela: dükkânın rengi
      const c = along + (rng() < 0.5 ? -1 : 1) * edge;
      box(c - 0.3, c + 0.3, 0.3, 1.1, 1.0, 1.08, linearColor(S.col || '#6c5b4b'));
      box(c - 0.32, c - 0.27, 0.16, 1.12, 0.95, 1.13, metal);
      box(c + 0.27, c + 0.32, 0.16, 1.12, 0.95, 1.13, metal);
    }
  }
  const m = g.mesh(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 }));
  if (m) addSplitByArea(scene, m);
}
