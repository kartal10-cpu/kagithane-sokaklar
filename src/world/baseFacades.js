// İki temel cephe: 'apt' (sade apartman) ve 'old' (ahşap panjurlu eski ev). Diğer çeşitler: apartmentFacades.js
// DİKKAT: Burada şehrin ortak zarı (seededRandom) kullanılıyor. Çağrıların sayısı ve sırası değişirse bütün şehir kayar.
import * as THREE from 'three';
import { seededPick, seededRandom } from '../core/utils.js';
import { addNoise, canvasTexture } from './textures.js';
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

const CELL = 64;
// Ölçüler bir pencere hücresinin (64 x 64) içinde: pane cam, frames fotoğrafla kaplanmayan yerler
const KINDS = {
  apt: { pane: [14, 12, 36, 36], frames: [[12, 10, 40, 38], [12, 48, 40, 4]] },
  old: { pane: [18, 10, 28, 40], frames: [[8, 8, 48, 46]] },
};

function placed([x, y, w, h], fx, fy) {
  return [fx * CELL + x, fy * CELL + y, w, h];
}

function drawApt(c, x, y) {
  c.fillStyle = '#d5d1c8';
  c.fillRect(x + 12, y + 10, 40, 38);
  drawGlass(c, x + 14, y + 12, 36, 36);
  c.fillStyle = '#c9c2b6';
  c.fillRect(x + 31, y + 12, 2, 36);
  c.fillRect(x + 12, y + 48, 40, 4);
  if (seededRandom() < .35) {
    // yarıya inik güneşlik
    c.fillStyle = seededPick(['#7a8f6a', '#b5603e', '#d9cfb0', '#6b7f9a']);
    c.fillRect(x + 14, y + 12, 36, 10);
  }
}

function drawOld(c, x, y) {
  c.fillStyle = '#5b3e2a';
  c.fillRect(x + 14, y + 8, 36, 46);
  drawGlass(c, x + 18, y + 10, 28, 40);
  c.fillStyle = '#7c5a40';
  c.fillRect(x + 31, y + 10, 2, 40);
  c.fillRect(x + 18, y + 28, 28, 2);
  c.fillStyle = '#6d4a32';
  c.fillRect(x + 8, y + 8, 6, 46);
  c.fillRect(x + 50, y + 8, 6, 46);
  c.fillStyle = 'rgba(0,0,0,.28)';
  for (let k = 2; k < 46; k += 3) {
    c.fillRect(x + 8.6, y + 8 + k, 4.8, 1);
    c.fillRect(x + 50.6, y + 8 + k, 4.8, 1);
  }
}

function facadeCanvas(kind, lit) {
  return scaledCanvas(lit ? FACADE_SCALE / 2 : FACADE_SCALE, (c, w, h) => {
    const { pane, frames } = KINDS[kind];
    c.fillStyle = lit ? '#000' : '#fff';
    c.fillRect(0, 0, w, h);
    for (let fy = 0; fy < 4; fy++) {
      for (let fx = 0; fx < 4; fx++) {
        const on = lit && seededRandom() < .42;
        const glow = seededRandom() < .5 ? '#ffd28e' : '#ffe7bd';
        if (lit) {
          if (on) drawLitWindow(c, placed(pane, fx, fy), glow);
          continue;
        }
        frames.forEach(r => drawStains(c, placed(r, fx, fy)));
        (kind === 'apt' ? drawApt : drawOld)(c, fx * CELL, fy * CELL);
        drawRecess(c, placed(pane, fx, fy));
      }
    }
    if (!lit) addNoise(c, w, h, .02, .06, 800);
  });
}

function roughnessCanvas(kind) {
  const { pane, frames } = KINDS[kind], allFrames = [], allPanes = [];
  for (let fy = 0; fy < 4; fy++) {
    for (let fx = 0; fx < 4; fx++) {
      frames.forEach(r => allFrames.push(placed(r, fx, fy)));
      allPanes.push(placed(pane, fx, fy));
    }
  }
  return scaledCanvas(FACADE_SCALE / 2, (c, w, h) => drawRoughness(c, w, h, allFrames, allPanes));
}

export const facadeTextures = {};
for (const k of ['apt', 'old']) {
  const rough = canvasTexture(roughnessCanvas(k));
  rough.colorSpace = THREE.NoColorSpace;
  facadeTextures[k] = addWallSurface(new THREE.MeshStandardMaterial({
    map: canvasTexture(facadeCanvas(k, false)),
    emissiveMap: canvasTexture(facadeCanvas(k, true)),
    emissive: new THREE.Color(0xffc477),
    emissiveIntensity: 0,
    vertexColors: true,
    roughness: 1,
    roughnessMap: rough,
  }), 'plaster', true);
}
