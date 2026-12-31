// Gece sokak lambalarının yere düşen ışığı ve lambanın çevresindeki parıltı.
// Bunlar gerçek ışık değil, üst üste binen saydam resimlerdir: yüzlerce gerçek ışık oyunu dondururdu.
import * as THREE from 'three';
import { canvasTexture, makeCanvas } from './textures.js';
import { ChunkedInstances } from './chunkedInstances.js';

const POOL_SIZE = 15; // yerdeki ışığın çapı (m)
const LAMP_COLOR = 0xffc27a;

// Ortası parlak, kenara doğru yumuşakça sönen daire
function softCircle(power) {
  return canvasTexture(makeCanvas(128, 128, (c, w, h) => {
    const img = c.createImageData(w, h);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const d = Math.min(1, Math.hypot(x - w / 2 + .5, y - h / 2 + .5) / (w / 2));
        const v = Math.round(255 * Math.pow(1 - d, power)), i = (y * w + x) * 4;
        img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
        img.data[i + 3] = 255;
      }
    }
    c.putImageData(img, 0, 0);
  }));
}

const glowOptions = {
  color: 0x000000,
  transparent: true,
  blending: THREE.AdditiveBlending,
  depthWrite: false,
  fog: false,
};
const poolMaterial = new THREE.MeshBasicMaterial({ ...glowOptions, map: softCircle(1.7) });
const haloMaterial = new THREE.PointsMaterial({ ...glowOptions, map: softCircle(3), size: 3.2 });
const meshes = [];

// lamps: [x, z, yön]; lambanın başı direkten 1,15 m yola doğru uzanır (streetProps.js)
export function buildLampGlow(scene, lamps) {
  const dir = { n: [0, -1], s: [0, 1], w: [-1, 0], e: [1, 0] };
  const pools = new ChunkedInstances(new THREE.PlaneGeometry(POOL_SIZE, POOL_SIZE).rotateX(-Math.PI / 2), poolMaterial,
    lamps.length);
  const heads = new Float32Array(lamps.length * 3), m = new THREE.Matrix4();
  lamps.forEach(([x, z, f], i) => {
    const px = x + dir[f][0] * 1.15, pz = z + dir[f][1] * 1.15;
    pools.setMatrixAt(i, m.makeTranslation(px, .2, pz));
    heads.set([px, 6.3, pz], i * 3);
  });
  pools.addTo(scene);
  const halo = new THREE.Points(new THREE.BufferGeometry(), haloMaterial);
  halo.geometry.setAttribute('position', new THREE.BufferAttribute(heads, 3));
  scene.add(halo);
  meshes.push(...pools.meshes, halo);
  setLampGlow(0);
}

// night: 0 (gündüz) … 1 (gece)
export function setLampGlow(night) {
  for (const o of meshes) o.visible = night > .02;
  poolMaterial.color.setHex(LAMP_COLOR).multiplyScalar(night * .34);
  haloMaterial.color.setHex(LAMP_COLOR).multiplyScalar(night * .55);
}
