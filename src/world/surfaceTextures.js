// Asfalt ve kaldırım için gerçek fotoğraf dokuları (Poly Haven, CC0; public/textures/).
// Oyun önce kodla çizilmiş eski dokularla açılır; fotoğraflar yüklenince onların yerine geçer.
// Yüklenemezse eski dokular kalır, oyun bozulmaz.
// "normal" dokusu, düz bir yüzeye ışıkta tümsek ve çukur varmış gibi gölge veren özel bir resimdir.
import * as THREE from 'three';
import { reportError } from '../core/errors.js';
import { materials } from './textures.js';

const BASE = import.meta.env.BASE_URL + 'textures/';
const loader = new THREE.TextureLoader();

// repeat: doku kaç kez tekrar etsin. Asfalt zemini 1640 m'lik tek bir düzlem, doku 3 m'yi kaplıyor.
// Kaldırımda 1 doku birimi 3,2 m; kaldırım dokusu 1,8 m'yi kaplıyor.
const SURFACES = [
  { material: materials.asphalt, color: 'asphalt_color.jpg', normal: 'asphalt_normal.jpg', repeat: 1640 / 3, tint: 0xb4b4b4, normalScale: 0.8 },
  { material: materials.pave, color: 'pavement_color.jpg', normal: 'pavement_normal.jpg', repeat: 3.2 / 1.8, tint: 0xffffff, normalScale: 1 },
];

function load(file, isColor, repeat) {
  return new Promise((resolve, reject) => {
    loader.load(BASE + file, t => {
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(repeat, repeat);
      t.anisotropy = 8;
      t.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
      resolve(t);
    }, undefined, reject);
  });
}

export function loadSurfaceTextures() {
  for (const s of SURFACES) {
    Promise.all([load(s.color, true, s.repeat), load(s.normal, false, s.repeat)]).then(([map, normalMap]) => {
      const m = s.material;
      m.map = map;
      m.normalMap = normalMap;
      m.normalScale.set(s.normalScale, s.normalScale);
      m.color.setHex(s.tint);
      m.needsUpdate = true;
    }).catch(e => reportError('Yüzey dokusu yüklenemedi: ' + s.color, e));
  }
  // Ağaç kabuğu: türün rengi köşe renginden gelir, resmin ortalaması 1'e çekilir
  load('bark_color.jpg', true, 1).then(map => {
    materials.trunk.map = map;
    materials.trunk.color.setRGB(7, 8.4, 13);
    materials.trunk.needsUpdate = true;
  }).catch(e => reportError('Ağaç kabuğu yüklenemedi', e));
}
