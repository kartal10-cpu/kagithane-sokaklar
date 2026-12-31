// Yolların üstündeki ayrıntılar: asfalt yaması, çatlak, yağ lekesi, rögar kapağı, lastik izi.
// Hepsi tek bir resmin (atlas) parçalarıdır ve şehrin her yerinde tek malzemeyle çizilir.
// Yerleri kendi zarımızla seçilir, şehrin zarına dokunulmaz.
import * as THREE from 'three';
import { makeRng } from './apartmentFacades.js';
import { addSplitByArea } from './chunkedInstances.js';
import { GeometryBuilder, whiteColor } from './geometry.js';
import { canvasTexture, makeCanvas, materials } from './textures.js';

const CELL = 256; // atlastaki bir parçanın kenarı; 3 sütun x 2 satır

function crack(c, rng, x, y, angle, length, width) {
  c.lineWidth = width;
  c.beginPath();
  c.moveTo(x, y);
  while (length > 0 && x > 14 && x < CELL - 14 && y > 14 && y < CELL - 14) {
    angle += rng.range(-.6, .6);
    x += Math.cos(angle) * 9;
    y += Math.sin(angle) * 9;
    length -= 9;
    c.lineTo(x, y);
    if (width > 1 && rng() < .16) {
      c.stroke();
      crack(c, rng, x, y, angle + rng.pick([-1, 1]), length * .6, width * .6);
      c.lineWidth = width;
      c.beginPath();
      c.moveTo(x, y);
    }
  }
  c.stroke();
}

const DRAW = {
  yama(c, rng) {
    c.fillStyle = 'rgba(22,22,24,.62)';
    c.fillRect(20, 34, 216, 188);
    for (let i = 0; i < 2600; i++) {
      c.fillStyle = `rgba(${rng() < .5 ? '0,0,0' : '150,150,150'},.16)`;
      c.fillRect(20 + rng() * 214, 34 + rng() * 186, 2, 2);
    }
    c.strokeStyle = 'rgba(8,8,8,.75)';
    c.lineWidth = 5;
    c.strokeRect(20, 34, 216, 188);
  },
  catlak(c, rng) {
    c.strokeStyle = 'rgba(12,12,12,.8)';
    c.lineJoin = 'round';
    for (let i = 0; i < 4; i++) crack(c, rng, rng.range(60, 190), rng.range(60, 190), rng() * 6.28, 210, 2.6);
  },
  yag(c, rng) {
    for (let i = 0; i < 16; i++) {
      const x = 128 + rng.range(-46, 46), y = 128 + rng.range(-46, 46), r = rng.range(16, 60);
      const g = c.createRadialGradient(x, y, 1, x, y, r);
      g.addColorStop(0, 'rgba(10,9,8,.3)');
      g.addColorStop(1, 'rgba(10,9,8,0)');
      c.fillStyle = g;
      c.fillRect(0, 0, CELL, CELL);
    }
  },
  rogar(c) {
    const disc = (r, color) => {
      c.fillStyle = color;
      c.beginPath();
      c.arc(128, 128, r, 0, 7);
      c.fill();
    };
    disc(122, 'rgba(20,20,20,.55)');
    disc(108, '#4b4c4d');
    disc(98, '#2c2d2e');
    disc(94, '#565657');
    c.fillStyle = '#333436';
    for (let y = 50; y < 210; y += 20) {
      for (let x = 50 + (y % 40 ? 0 : 10); x < 210; x += 20) {
        if (Math.hypot(x - 123, y - 123) < 80) c.fillRect(x, y, 11, 11);
      }
    }
  },
  iz(c) {
    for (const x of [66, 178]) {
      const g = c.createLinearGradient(0, 0, 0, CELL);
      g.addColorStop(0, 'rgba(8,8,8,0)');
      g.addColorStop(.35, 'rgba(8,8,8,.42)');
      g.addColorStop(1, 'rgba(8,8,8,0)');
      c.fillStyle = g;
      c.fillRect(x - 9, 0, 18, CELL);
    }
  },
};
const NAMES = Object.keys(DRAW);

const atlas = canvasTexture(makeCanvas(CELL * 3, CELL * 2, c => {
  NAMES.forEach((name, i) => {
    c.save();
    c.translate(i % 3 * CELL, Math.floor(i / 3) * CELL);
    c.beginPath();
    c.rect(0, 0, CELL, CELL);
    c.clip();
    DRAW[name](c, makeRng(900 + i));
    c.restore();
  });
}));
materials.roadDetail = new THREE.MeshStandardMaterial({
  map: atlas,
  transparent: true,
  depthWrite: false,
  roughness: .85,
});

// Yıpranmış yol çizgisi: beyaz boyanın altından yer yer asfalt görünür
materials.line.map = canvasTexture(makeCanvas(128, 128, c => {
  const rng = makeRng(31);
  c.fillStyle = '#fff';
  c.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 420; i++) {
    c.fillStyle = `rgba(62,62,64,${rng.range(.15, .75)})`;
    c.fillRect(rng() * 128, rng() * 128, rng.range(1, 7), rng.range(1, 4));
  }
}));

// Ölçüler metre: [genişlik, uzunluk]
const SIZES = { yama: [2.4, 2.2], catlak: [3.2, 3.2], yag: [2, 2.4], rogar: [.8, .8], iz: [1.9, 7] };
const CHOICES = ['yama', 'catlak', 'catlak', 'catlak', 'yag', 'yag', 'rogar', 'iz'];

// roads: { v: kuzey-güney mi, c: ortası, a-b: uçları, w: genişliği }
export function buildRoadDetails(scene, roads) {
  const g = new GeometryBuilder(), rng = makeRng(5150);
  for (const r of roads) {
    for (let s = r.a + 6; s < r.b - 8; s += rng.range(6, 13)) {
      const name = rng.pick(CHOICES), size = SIZES[name], i = NAMES.indexOf(name);
      const k = name === 'rogar' ? 1 : rng.range(.75, 1.25), lane = rng.pick([-1, 1]) * r.w / 4;
      const off = lane + rng.range(-.5, .5), half = [size[0] * k / 2, size[1] * k / 2];
      const [hx, hz] = r.v ? half : [half[1], half[0]];
      const x = r.v ? r.c + off : s, z = r.v ? s : r.c + off;
      const u0 = i % 3 / 3, u1 = u0 + 1 / 3, v1 = 1 - Math.floor(i / 3) / 2, v0 = v1 - .5;
      const a = [x - hx, .012, z + hz], b = [x + hx, .012, z + hz];
      const c = [x + hx, .012, z - hz], d = [x - hx, .012, z - hz];
      const corners = r.v ? [a, b, c, d] : [b, c, d, a];
      g.quad(...corners, [0, 1, 0], [u0, v0, u1, v1], whiteColor);
    }
  }
  const mesh = g.mesh(materials.roadDetail, false);
  if (mesh) addSplitByArea(scene, mesh);
}
