// Ağaç yaprakları: her taç, üstünde bir tutam yaprak resmi olan küçük saydam kartlardan kurulur.
// Ortadaki koyu çekirdek, kartların arasından gökyüzünün çok görünmesini önler.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { isTouch } from '../core/renderer.js';
import { makeRng } from './apartmentFacades.js';
import { canvasTexture, makeCanvas } from './textures.js';

const SIZE = 256;
// Yaprak kartları ekran kartını en çok yoran parçadır: sayı azalınca kart büyütülür, taç dolu kalır
const CARD_SHARE = isTouch ? .45 : .68, CARD_GROW = isTouch ? 1.35 : 1.14;

function drawLeaf(c, x, y, length, angle, light) {
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  c.fillStyle = `rgb(${light * .93},${light},${light * .72})`;
  c.beginPath();
  c.moveTo(0, 0);
  c.quadraticCurveTo(length * .42, -length * .4, length, 0);
  c.quadraticCurveTo(length * .42, length * .4, 0, 0);
  c.fill();
  c.strokeStyle = `rgba(${light * .6},${light * .65},${light * .4},.7)`;
  c.lineWidth = 1;
  c.beginPath();
  c.moveTo(0, 0);
  c.lineTo(length * .9, 0);
  c.stroke();
  c.restore();
}

// Ortadan dışa uzanan dalcıklar, üstünde üst üste binen yapraklar (arkadakiler koyu)
export const leafTexture = canvasTexture(makeCanvas(SIZE, SIZE, c => {
  const rng = makeRng(4242), mid = SIZE / 2;
  for (let layer = 0; layer < 3; layer++) {
    const count = 95 - layer * 15;
    for (let i = 0; i < count; i++) {
      const a = rng() * Math.PI * 2, d = Math.sqrt(rng()) * (mid - 34);
      const light = [120, 175, 225][layer] + rng.range(-22, 22);
      drawLeaf(c, mid + Math.cos(a) * d, mid + Math.sin(a) * d, rng.range(20, 32), a + rng.range(-1, 1), light);
    }
  }
  // tam orta delik kalmasın: taçların çekirdeği de resmin ortasıyla kaplanır
  c.globalCompositeOperation = 'destination-over';
  c.fillStyle = 'rgb(74,84,56)';
  c.beginPath();
  c.arc(mid, mid, 74, 0, 7);
  c.fill();
}));

const rngDirection = rng => {
  const y = rng.range(-.85, 1), a = rng() * Math.PI * 2, s = Math.sqrt(Math.max(0, 1 - y * y));
  return new THREE.Vector3(Math.cos(a) * s, y, Math.sin(a) * s);
};

function solidCore(cx, cy, cz, r, sy) {
  const g = new THREE.IcosahedronGeometry(r * .62, 1);
  const p = g.attributes.position, uv = g.attributes.uv, colors = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const shade = .55 + .35 * (p.getY(i) / r * .5 + .5);
    colors.fill(shade, i * 3, i * 3 + 3);
    p.setXYZ(i, cx + p.getX(i), cy + p.getY(i) * sy, cz + p.getZ(i));
    // resmin dolu olan orta kısmı
    uv.setXY(i, .32 + uv.getX(i) * 1.6 % .36, .32 + uv.getY(i) * 1.1 % .36);
  }
  g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return g;
}

// Bir yaprak öbeği. count: kart sayısı, size: kartın kenarı (m)
export function leafCluster(cx, cy, cz, r, sy, seed, count, size) {
  const rng = makeRng(seed * 7919), pos = [], nrm = [], uv = [], col = [];
  const right = new THREE.Vector3(), up = new THREE.Vector3(), face = new THREE.Vector3(), v = new THREE.Vector3();
  for (let i = 0; i < count * CARD_SHARE; i++) {
    const dir = rngDirection(rng), out = r * rng.range(.62, 1);
    const at = new THREE.Vector3(cx + dir.x * out, cy + dir.y * out * sy, cz + dir.z * out);
    face.copy(dir).add(v.set(rng.range(-.7, .7), rng.range(-.7, .7), rng.range(-.7, .7))).normalize();
    right.set(face.z, 0, -face.x).normalize();
    up.crossVectors(face, right);
    const roll = rng() * Math.PI * 2, cs = Math.cos(roll), sn = Math.sin(roll), h = size * CARD_GROW * rng.range(.8, 1.2) / 2;
    const corner = (a, b) => at.clone()
      .addScaledVector(right, (a * cs - b * sn) * h)
      .addScaledVector(up, (a * sn + b * cs) * h);
    const quad = [corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1)];
    const quadUv = [[0, 0], [1, 0], [1, 1], [0, 1]];
    const shade = (.8 + .5 * (dir.y * .5 + .5)) * rng.range(.86, 1.14);
    // iki yüzü de ayrı üçgenle: ışık, kartın değil tacın yuvarlağına göre düşsün
    for (const k of [0, 1, 2, 0, 2, 3, 2, 1, 0, 3, 2, 0]) {
      const q = quad[k];
      pos.push(q.x, q.y, q.z);
      uv.push(...quadUv[k]);
      v.set(q.x - cx, (q.y - cy) / sy, q.z - cz).normalize();
      nrm.push(v.x, v.y, v.z);
      col.push(shade, shade, shade);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return mergeGeometries([solidCore(cx, cy, cz, r, sy), g]);
}
