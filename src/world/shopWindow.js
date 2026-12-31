// Dükkân vitrini: camın arkasında raflar ya da masalar, tavan lambası ve kapı görünen bir resim. Gece içi aydınlık olur.
import * as THREE from 'three';
import { canvasTexture, makeCanvas } from './textures.js';
import { makeRng } from './apartmentFacades.js';

const W = 1024, H = 320;
const DOOR = [430, 40, 164, 270];
const POSTS = [0, 210, 420, 594, 804, 1014]; // alüminyum dikmelerin yeri

function drawShelves(c, rng) {
  const goods = ['#8c4a3a', '#a8895a', '#5f6f4c', '#53687a', '#b7ab94', '#7a5a48', '#93836b', '#a35f42', '#6d6a64'];
  for (const [x0, x1] of [[16, 414], [604, 1008]]) {
    for (let y = 92; y <= 262; y += 34) {
      for (let x = x0; x < x1 - 14;) {
        // aynı maldan yan yana birkaç tane
        const w = rng.range(7, 13), h = rng.range(13, 25), color = rng.pick(goods), n = Math.floor(rng.range(2, 6));
        for (let k = 0; k < n && x < x1 - 14; k++, x += w) {
          c.fillStyle = color;
          c.fillRect(x, y - h, w - 1.5, h);
          c.fillStyle = 'rgba(255,255,255,.22)';
          c.fillRect(x + 1, y - h * .7, w - 3.5, h * .28);
        }
        x += rng.range(0, 6);
      }
      c.fillStyle = '#3a2f24';
      c.fillRect(x0, y, x1 - x0, 4);
      c.fillStyle = 'rgba(0,0,0,.3)';
      c.fillRect(x0, y + 4, x1 - x0, 5);
    }
  }
}

// Kahvehane, berber, usta dükkânı: duvarda çerçeveler, önde masa ve sandalyeler, arkada tezgâh
function drawRoom(c, rng) {
  c.fillStyle = 'rgba(58,40,26,.55)';
  c.fillRect(0, 150, W, 93); // ahşap lambri
  for (let x = 0; x < W; x += 22) {
    c.fillStyle = 'rgba(0,0,0,.2)';
    c.fillRect(x, 150, 2, 93);
  }
  for (const x of [60, 150, 270, 640, 730, 860, 950]) {
    const w = rng.range(34, 62), h = rng.range(30, 46);
    c.fillStyle = '#33271c';
    c.fillRect(x, 88, w, h);
    c.fillStyle = rng.pick(['#8a8674', '#6f7f84', '#93806a']);
    c.fillRect(x + 4, 92, w - 8, h - 8);
  }
  c.fillStyle = '#46311f';
  c.fillRect(612, 190, 190, 66);
  c.fillStyle = '#7c6248';
  c.fillRect(606, 184, 202, 8);
  for (const x of [70, 250, 850]) {
    c.fillStyle = '#6b4c31';
    c.fillRect(x, 218, 104, 8);
    c.fillStyle = '#2b2119';
    c.fillRect(x + 48, 226, 8, 56);
    for (const sx of [x - 26, x + 100]) {
      c.fillRect(sx, 206, 5, 76);
      c.fillRect(sx, 244, 30, 6);
      c.fillRect(sx + 25, 250, 5, 32);
    }
  }
}

function drawInside(c, kind) {
  const rng = makeRng(77);
  const back = c.createLinearGradient(0, 0, 0, H);
  back.addColorStop(0, '#8f8674');
  back.addColorStop(.75, '#5d5344');
  back.addColorStop(.76, '#4a453e');
  back.addColorStop(1, '#2c2925');
  c.fillStyle = back;
  c.fillRect(0, 0, W, H);
  (kind === 'raf' ? drawShelves : drawRoom)(c, rng);
  // tavan lambaları
  for (const x of [130, 330, 512, 690, 890]) {
    const g = c.createRadialGradient(x, 24, 4, x, 24, 120);
    g.addColorStop(0, 'rgba(255,236,196,.85)');
    g.addColorStop(1, 'rgba(255,236,196,0)');
    c.fillStyle = g;
    c.fillRect(x - 120, 0, 240, 150);
  }
}

function drawFrame(c, color) {
  c.fillStyle = color;
  c.fillRect(0, 0, W, 12);
  c.fillRect(0, H - 26, W, 26);
  for (const x of POSTS) c.fillRect(x, 0, 10, H);
  c.fillRect(DOOR[0] - 10, DOOR[1] - 10, DOOR[2] + 20, 10);
}

const colorCanvas = kind => makeCanvas(W, H, c => {
  drawInside(c, kind);
  // camın üstüne düşen gökyüzü yansıması
  const sky = c.createLinearGradient(0, 0, W * .5, H);
  sky.addColorStop(0, 'rgba(150,175,195,.38)');
  sky.addColorStop(.5, 'rgba(70,85,98,.3)');
  sky.addColorStop(1, 'rgba(30,36,42,.4)');
  c.fillStyle = sky;
  c.fillRect(0, 0, W, H);
  drawFrame(c, '#6d7276');
  c.fillStyle = '#c9ccce';
  c.fillRect(DOOR[0] + DOOR[2] - 16, 150, 6, 60);
});
const lightCanvas = kind => makeCanvas(W, H, c => {
  drawInside(c, kind);
  drawFrame(c, '#000');
});
const roughMap = canvasTexture(makeCanvas(W, H, c => {
  c.fillStyle = 'rgb(0,18,0)';
  c.fillRect(0, 0, W, H);
  drawFrame(c, 'rgb(0,110,0)');
}));
roughMap.colorSpace = THREE.NoColorSpace;

function shopWindowMaterial(kind) {
  return new THREE.MeshStandardMaterial({
    map: canvasTexture(colorCanvas(kind)),
    emissiveMap: canvasTexture(lightCanvas(kind)),
    emissive: new THREE.Color(0xffe2b8),
    emissiveIntensity: 0,
    roughnessMap: roughMap,
    roughness: 1,
  });
}
// raf: mal satan dükkân · oda: içinde oturulan ya da çalışılan dükkân
export const shopWindowMaterials = { raf: shopWindowMaterial('raf'), oda: shopWindowMaterial('oda') };
export function shopWindowKind(type) {
  return ['bakkal', 'market', 'giyim', 'kuyumcu'].includes(type) ? 'raf' : 'oda';
}

// night: 0 (gündüz) … 1 (gece)
export function setShopWindowLight(night) {
  for (const k in shopWindowMaterials) shopWindowMaterials[k].emissiveIntensity = .12 + night * .7;
}
