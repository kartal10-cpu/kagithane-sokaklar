// Bina cepheleri ve zeminler için kodla üretilen dokular (resimler) ve malzemeler.
import * as THREE from 'three';
import { seededRandom, seededInt, seededRange } from '../core/utils.js';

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
export const materials = {
  asphalt: new THREE.MeshStandardMaterial({ map: textures.asphalt, roughness: .95 }),
  pave: new THREE.MeshStandardMaterial({ map: textures.pave, roughness: .9 }),
  grass: new THREE.MeshStandardMaterial({ map: textures.grass, roughness: 1 }),
  stone: new THREE.MeshStandardMaterial({ map: textures.stone, roughness: .9 }),
  roof: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95 }),
  white: new THREE.MeshStandardMaterial({ color: 0xf2f0ea, roughness: .7 }),
  line: new THREE.MeshStandardMaterial({ color: 0xc4c1b6, roughness: .85 }),
  curb: new THREE.MeshStandardMaterial({ color: 0x9b978e, roughness: .9 }),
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
