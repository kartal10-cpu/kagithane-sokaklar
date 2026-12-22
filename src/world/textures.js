// Bina cepheleri ve zeminler için kodla üretilen dokular (resimler) ve malzemeler.
import * as THREE from 'three';
import { seededRandom, seededPick, seededInt, seededRange } from '../core/utils.js';

// ---------------- textures ----------------
export function makeCanvas(w, h, f) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  f(c.getContext('2d'), w, h);
  return c;
}

export function canvasTexture(c, rep) {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (rep) t.repeat.set(rep, rep);
  return t;
}

export function addNoise(ctx, w, h, a, b, n) {
  for (let i = 0; i < n; i++) {
    ctx.fillStyle = `rgba(${seededRandom()<.5?0:255},${seededRandom()<.5?0:255},${seededRandom()<.5?0:255},${seededRange(a,b)})`;
    ctx.fillRect(seededRandom() * w, seededRandom() * h, seededRange(1, 3), seededRange(1, 3));
  }
}

export const textures = {};
textures.asphalt = canvasTexture(makeCanvas(256, 256, (c, w, h) => {
    c.fillStyle = '#3c3c3e';
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 5000; i++) {
      const v = seededInt(40, 90);
      c.fillStyle = `rgb(${v},${v},${v+2})`;
      c.fillRect(seededRandom() * w, seededRandom() * h, seededRange(1, 2.5), seededRange(1, 2.5));
    }
    c.strokeStyle = 'rgba(20,20,20,.5)';
    for (let i = 0; i < 6; i++) {
      c.beginPath();
      c.moveTo(seededRandom() * w, seededRandom() * h);
      c.lineTo(seededRandom() * w, seededRandom() * h);
      c.stroke();
    }
  }));
textures.asphalt.repeat.set(160, 160);
textures.pave = canvasTexture(makeCanvas(128, 128, (c, w, h) => {
    c.fillStyle = '#b9b2a6';
    c.fillRect(0, 0, w, h);
    for (let y = 0; y < 4; y++) {
      for (let x = 0; x < 4; x++) {
        const v = seededInt(170, 200);
        c.fillStyle = `rgb(${v},${v-6},${v-14})`;
        c.fillRect(x * 32 + 1, y * 32 + 1, 30, 30);
      }
    }
    addNoise(c, w, h, .03, .08, 600);
  }));
textures.grass = canvasTexture(makeCanvas(128, 128, (c, w, h) => {
    c.fillStyle = '#5f7d3e';
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 2500; i++) {
      c.fillStyle = `hsl(${seededRange(75,105)},${seededRange(30,50)}%,${seededRange(22,38)}%)`;
      c.fillRect(seededRandom() * w, seededRandom() * h, 1, seededRange(1, 4));
    }
  }));
textures.stone = canvasTexture(makeCanvas(128, 64, (c, w, h) => {
    c.fillStyle = '#8f877a';
    c.fillRect(0, 0, w, h);
    for (let y = 0; y < 4; y++) {
      for (let x = 0; x < 4; x++) {
        const v = seededInt(120, 160);
        c.fillStyle = `rgb(${v},${v-8},${v-18})`;
        c.fillRect(x * 32 + (y % 2) * 16 + 1, y * 16 + 1, 30, 14);
      }
    }
  }));
// facades: each texture = 4 window columns x 4 floors
export function facadeCanvas(kind, lit) { return makeCanvas(256, 256, (c, w, h) => {
    const cw = 64, ch = 64;
    c.fillStyle = lit ? '#000' : '#fff';
    c.fillRect(0, 0, w, h);
    for (let fy = 0; fy < 4; fy++) {
      for (let fx = 0; fx < 4; fx++) {
        const x = fx * cw, y = fy * ch;
        const on = lit && seededRandom() < .42;
        const glow = seededRandom() < .5 ? '#ffd28e' : '#ffe7bd';
        if (kind === 'apt') {
          if (lit) {
            if (on) {
              c.fillStyle = glow;
              c.fillRect(x + 14, y + 12, 36, 36);
            }
            continue;
          }
          c.fillStyle = '#e8e2d8';
          c.fillRect(x, y + 56, cw, 8);
          c.fillStyle = '#3d4148';
          c.fillRect(x + 14, y + 12, 36, 36);
          c.fillStyle = '#9aa4ad';
          c.fillRect(x + 15, y + 13, 16, 34);
          c.globalAlpha = .25;
          c.fillStyle = '#fff';
          c.fillRect(x + 16, y + 14, 6, 32);
          c.globalAlpha = 1;
          c.fillStyle = '#c9c2b6';
          c.fillRect(x + 31, y + 12, 2, 36);
          c.fillRect(x + 12, y + 48, 40, 4);
          if (seededRandom() < .35) {
            c.fillStyle = seededPick(['#7a8f6a', '#b5603e', '#d9cfb0', '#6b7f9a']);
            c.fillRect(x + 14, y + 12, 36, 10);
          }
        } else if (kind === 'old') {
          if (lit) {
            if (on) {
              c.fillStyle = glow;
              c.fillRect(x + 18, y + 10, 28, 40);
            }
            continue;
          }
          c.fillStyle = '#d8cdb9';
          c.fillRect(x, y + 58, cw, 6);
          c.fillStyle = '#5b3e2a';
          c.fillRect(x + 14, y + 8, 36, 46);
          c.fillStyle = '#2f3337';
          c.fillRect(x + 18, y + 10, 28, 40);
          c.fillStyle = '#7c5a40';
          c.fillRect(x + 31, y + 10, 2, 40);
          c.fillRect(x + 18, y + 28, 28, 2);
          c.fillStyle = '#6d4a32';
          c.fillRect(x + 8, y + 8, 6, 46);
          c.fillRect(x + 50, y + 8, 6, 46);
        }
      }
    }
    if (!lit) addNoise(c, w, h, .02, .06, 800);
  }); }
// Pürüzlülük haritası: duvar mat (açık gri), camlar parlak (koyu). Böylece camlarda gökyüzü yansır.
// Pencerelerin yeri her cephe türünde sabit; rastgele sayı kullanmıyoruz ki şehrin rastgele düzeni değişmesin.
const windowRects = { apt: [14, 12, 36, 36], old: [18, 10, 28, 40] };
export function facadeRoughnessCanvas(kind) { return makeCanvas(256, 256, (c, w, h) => {
    c.fillStyle = 'rgb(230,230,230)';
    c.fillRect(0, 0, w, h);
    const r = windowRects[kind];
    if (!r) return;
    c.fillStyle = 'rgb(30,30,30)';
    for (let fy = 0; fy < 4; fy++) {
      for (let fx = 0; fx < 4; fx++) c.fillRect(fx * 64 + r[0], fy * 64 + r[1], r[2], r[3]);
    }
  }); }
export const facadeTextures = {};
for (const k of ['apt', 'old']) {
  const rough = canvasTexture(facadeRoughnessCanvas(k));
  rough.colorSpace = THREE.NoColorSpace;
  facadeTextures[k] = new THREE.MeshStandardMaterial({
    map: canvasTexture(facadeCanvas(k, false)),
    emissiveMap: canvasTexture(facadeCanvas(k, true)),
    emissive: new THREE.Color(0xffc477),
    emissiveIntensity: 0,
    vertexColors: true,
    roughness: 1,
    roughnessMap: rough,
    metalness: 0,
  });
}
export const materials = {
  asphalt: new THREE.MeshStandardMaterial({ map: textures.asphalt, roughness: .95 }),
  pave: new THREE.MeshStandardMaterial({ map: textures.pave, roughness: .9 }),
  grass: new THREE.MeshStandardMaterial({ map: textures.grass, roughness: 1 }),
  stone: new THREE.MeshStandardMaterial({ map: textures.stone, roughness: .9 }),
  roof: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95 }),
  white: new THREE.MeshStandardMaterial({ color: 0xf2f0ea, roughness: .7 }),
  line: new THREE.MeshBasicMaterial({ color: 0xe9e4d6 }),
  curb: new THREE.MeshStandardMaterial({ color: 0xcbc6bc, roughness: .8 }),
  dark: new THREE.MeshStandardMaterial({ color: 0x2a2c2f, roughness: .6 }),
  metal: new THREE.MeshStandardMaterial({ color: 0x5c6166, roughness: .4, metalness: .6 }),
  glass: new THREE.MeshStandardMaterial({
    color: 0x2c3a44,
    roughness: .1,
    metalness: .5,
    emissive: new THREE.Color(0xffd9a0),
    emissiveIntensity: 0,
  }),
  lamp: new THREE.MeshBasicMaterial({ color: 0x8a8070 }),
  trunk: new THREE.MeshStandardMaterial({ color: 0x5a4434, roughness: 1 }),
  leaf: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .9 }),
};
textures.pave.repeat.set(1, 1);
