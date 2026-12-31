// Apartmanlar için farklı cephe çeşitleri: panjurlu, salon pencereli, tuğla, mozaik şeritli.
// Her çeşit 4 sütun x 4 kat pencereli bir resim (eski 'apt' cephesiyle aynı ölçü), gece yanan
// pencereler için ikinci bir resim ve camları parlatan bir pürüzlülük resmi içerir.
// ÖNEMLİ: Burada şehrin ortak zarını (seededRandom) kullanmıyoruz. Kullansaydık şehrin
// rastgele düzeni (dükkânların, binaların yeri) kayardı. Kendi küçük zarımız var: makeRng.
import * as THREE from 'three';
import { makeCanvas, canvasTexture } from './textures.js';
import { addWallSurface } from './wallSurfaces.js';
import {
  FACADE_SCALE,
  drawGlass,
  drawLitWindow,
  drawRecess,
  drawRoughness,
  drawStains,
  scaledCanvas,
} from './windowDrawing.js';

// Tohumdan (seed) her seferinde aynı sırayı veren küçük rastgele sayı üreteci.
export function makeRng(seed) {
  let s = seed | 0;
  const next = () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  next.range = (a, b) => a + next() * (b - a);
  next.pick = arr => arr[Math.floor(next() * arr.length)];
  return next;
}

const CELL = 64; // bir pencere hücresi: 3,4 m genişlik x 3,1 m kat yüksekliği

function noise(c, w, h, rng, count) {
  for (let i = 0; i < count; i++) {
    const v = rng() < 0.5 ? 0 : 255;
    c.fillStyle = `rgba(${v},${v},${v},${rng.range(0.02, 0.06)})`;
    c.fillRect(rng() * w, rng() * h, rng.range(1, 3), rng.range(1, 3));
  }
}

// Her çeşit: draw (bir hücreyi çizer), windows (cam dikdörtgenleri),
// frames (fotoğrafla kaplanmayacak yerler), finish (duvar fotoğrafı: wallSurfaces.js), palette (isteğe bağlı duvar renkleri)
const VARIANTS = [
  { // Panjurlu: çift kanatlı uzun pencere, yanlarda ahşap panjur, altında mermer denizlik
    name: 'panjurlu',
    finish: 'plaster',
    frames: () => [[7, 8, 50, 44], [12, 52, 40, 4]],
    windows: () => [[19, 11, 26, 38]],
    draw(c, x, y, fx, fy, rng) {
      c.fillStyle = '#f3f0e9'; c.fillRect(x + 16, y + 8, 32, 44);
      drawGlass(c, x + 19, y + 11, 26, 38, 0.5);
      c.fillStyle = '#e4ded2'; c.fillRect(x + 31, y + 11, 2, 38);
      const shutter = this.shutter;
      c.fillStyle = shutter; c.fillRect(x + 7, y + 8, 8, 44); c.fillRect(x + 49, y + 8, 8, 44);
      c.fillStyle = 'rgba(0,0,0,.18)'; for (let k = 0; k < 44; k += 4) { c.fillRect(x + 7, y + 8 + k, 8, 1); c.fillRect(x + 49, y + 8 + k, 8, 1); }
      c.fillStyle = '#ebe8e1'; c.fillRect(x + 12, y + 52, 40, 4);
    },
    shutter: '#56704e',
  },
  { // Salon: geniş üçlü salon penceresi ile dar pencere sırayla, pencere altında renkli şerit
    name: 'salon',
    finish: 'smooth',
    frames: fx => fx % 2 === 0 ? [[3, 10, 58, 38]] : [[19, 10, 26, 38]],
    windows: fx => fx % 2 === 0 ? [[5, 12, 54, 34]] : [[21, 12, 22, 34]],
    draw(c, x, y, fx, fy, rng) {
      c.fillStyle = '#c98a62'; c.fillRect(x, y + 50, CELL, 6);
      if (fx % 2 === 0) {
        c.fillStyle = '#d9dcdf'; c.fillRect(x + 3, y + 10, 58, 38);
        drawGlass(c, x + 5, y + 12, 54, 34, 0.3);
        c.fillStyle = '#d9dcdf'; c.fillRect(x + 22, y + 12, 2, 34); c.fillRect(x + 40, y + 12, 2, 34);
      } else {
        c.fillStyle = '#d9dcdf'; c.fillRect(x + 19, y + 10, 26, 38);
        drawGlass(c, x + 21, y + 12, 22, 34, 0.5);
      }
      if (rng() < 0.3) { c.fillStyle = rng.pick(['#7a8f6a', '#b5603e', '#d9cfb0', '#6b7f9a']); c.fillRect(x + (fx % 2 === 0 ? 5 : 21), y + 12, fx % 2 === 0 ? 54 : 22, 9); }
    },
  },
  { // Tuğla: kırmızı tuğla duvar, beyaz çerçeveli pencere, üstünde beton lento
    name: 'tugla',
    finish: 'brick',
    frames: () => [[14, 10, 36, 42], [12, 6, 40, 5], [12, 52, 40, 4]],
    palette: ['#f4eee8', '#fff1e6', '#eee4dc', '#f8ece2'],
    windows: () => [[17, 13, 30, 36]],
    draw(c, x, y) {
      c.fillStyle = '#cfcac3'; c.fillRect(x + 12, y + 6, 40, 5);
      c.fillStyle = '#f5f3ef'; c.fillRect(x + 14, y + 10, 36, 42);
      drawGlass(c, x + 17, y + 13, 30, 36, 0.5);
      c.fillStyle = '#f5f3ef'; c.fillRect(x + 31, y + 13, 2, 36);
      c.fillStyle = '#cfcac3'; c.fillRect(x + 12, y + 52, 40, 4);
    },
  },
  { // Mozaik: pencereler arasında dikey seramik şerit, alüminyum sürgülü pencere
    name: 'mozaik',
    finish: 'concrete',
    frames: () => [[0, 0, 11, 64], [16, 11, 40, 36], [14, 47, 44, 4]],
    windows: () => [[18, 13, 36, 32]],
    draw(c, x, y, fx, fy, rng) {
      const tile = this.tile;
      for (let ty = 0; ty < CELL; ty += 4) for (let tx = 0; tx < 10; tx += 4) {
        const v = rng.range(-10, 10);
        c.fillStyle = `rgb(${tile[0] + v},${tile[1] + v},${tile[2] + v})`;
        c.fillRect(x + tx + 1, y + ty + 1, 3, 3);
      }
      c.fillStyle = '#b9bdc1'; c.fillRect(x + 16, y + 11, 40, 36);
      drawGlass(c, x + 18, y + 13, 36, 32, 0.5);
      c.fillStyle = '#b9bdc1'; c.fillRect(x + 35, y + 13, 2, 32);
      c.fillStyle = '#e6e3dc'; c.fillRect(x + 14, y + 47, 44, 4);
    },
    tile: [92, 118, 140],
  },
];

// mode: 'color' (boya), 'lit' (gece yanan pencereler), 'rough' (pürüz ve duvar/pencere ayrımı)
function facadeCanvas(v, mode, seed) {
  const rng = makeRng(seed);
  return scaledCanvas(mode === 'color' ? FACADE_SCALE : FACADE_SCALE / 2, (c, w, h) => {
    const cells = [];
    for (let fy = 0; fy < 4; fy++) for (let fx = 0; fx < 4; fx++) cells.push([fx, fy]);
    const placed = (list, fx, fy) => list.map(r => [fx * CELL + r[0], fy * CELL + r[1], r[2], r[3]]);
    if (mode === 'rough') {
      const all = key => cells.flatMap(([fx, fy]) => placed(v[key](fx), fx, fy));
      drawRoughness(c, w, h, all('frames'), all('windows'));
      return;
    }
    c.fillStyle = mode === 'lit' ? '#000' : '#fff';
    c.fillRect(0, 0, w, h);
    for (const [fx, fy] of cells) {
      const panes = placed(v.windows(fx), fx, fy);
      if (mode === 'lit') {
        for (const r of panes) if (rng() < 0.42) drawLitWindow(c, r, rng() < 0.5 ? '#ffd28e' : '#ffe7bd');
        continue;
      }
      placed(v.frames(fx), fx, fy).forEach(r => { if (r[3] < CELL) drawStains(c, r); });
      v.draw(c, fx * CELL, fy * CELL, fx, fy, rng);
      panes.forEach(r => drawRecess(c, r));
    }
    if (mode === 'color') noise(c, w, h, rng, 700);
  });
}

// Malzemeler: her çeşit için bir tane. time.js gece pencere ışığını bunlarda da yakar.
export const apartmentFacadeVariants = VARIANTS.map((v, i) => {
  const rough = canvasTexture(facadeCanvas(v, 'rough', 11 + i));
  rough.colorSpace = THREE.NoColorSpace;
  const material = new THREE.MeshStandardMaterial({
    map: canvasTexture(facadeCanvas(v, 'color', 101 + i)),
    emissiveMap: canvasTexture(facadeCanvas(v, 'lit', 201 + i)),
    emissive: new THREE.Color(0xffc477), emissiveIntensity: 0,
    vertexColors: true, roughness: 1, roughnessMap: rough,
  });
  addWallSurface(material, v.finish, true);
  return { name: v.name, palette: v.palette || null, material };
});

// Balkon korkuluğu: dikey demir çubuklu, arası boş (saydam) bir resim.
const railCanvas = makeCanvas(128, 64, (c, w, h) => {
  c.clearRect(0, 0, w, h);
  c.fillStyle = '#fff';
  c.fillRect(0, 0, w, 6); c.fillRect(0, h - 5, w, 5);
  for (let x = 2; x < w; x += 10) c.fillRect(x, 0, 3, h);
});
const railTexture = canvasTexture(railCanvas);
// Balkondan sarkan Türk bayrağı (kodla çizilir)
const flagCanvas = makeCanvas(192, 128, (c, w, h) => {
  c.fillStyle = '#d81e2a'; c.fillRect(0, 0, w, h);
  c.fillStyle = '#fff'; c.beginPath(); c.arc(64, 64, 32, 0, 7); c.fill();
  c.fillStyle = '#d81e2a'; c.beginPath(); c.arc(72, 64, 26, 0, 7); c.fill();
  c.fillStyle = '#fff'; c.beginPath();
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 6 : 15; c.lineTo(108 + Math.cos(a + Math.PI / 2) * r, 64 + Math.sin(a + Math.PI / 2) * r); }
  c.fill();
});
export const flagMaterial = new THREE.MeshStandardMaterial({ map: canvasTexture(flagCanvas), roughness: 0.9, side: THREE.DoubleSide });

// Kapalı balkon ve kapı camı: dört kanatlı, bazıları perdeli, gece yanmayan cam
const paneCanvas = makeCanvas(256, 160, c => {
  const parts = [[0.9, 0], [0.12, 1], [0.12, 2], [0.7, 3]]; // [perdenin payı, kaçıncı kanat]
  for (const [curtain, k] of parts) {
    c.save();
    c.scale(4, 4);
    drawGlass(c, k * 16, 0, 16, 40, curtain);
    drawRecess(c, [k * 16, 0, 16, 40]);
    c.restore();
  }
  c.fillStyle = '#c4c8cb';
  for (const x of [0, 62, 126, 190, 251]) c.fillRect(x, 0, 5, 160);
  c.fillRect(0, 0, 256, 6);
  c.fillRect(0, 153, 256, 7);
});
export const paneMaterial = new THREE.MeshStandardMaterial({ map: canvasTexture(paneCanvas), roughness: 0.14 });

export const railMaterial = new THREE.MeshStandardMaterial({ map: railTexture, alphaTest: 0.5, side: THREE.DoubleSide, vertexColors: true, roughness: 0.5, metalness: 0.4 });
