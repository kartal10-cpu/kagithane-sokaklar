// Bina duvarlarına gerçek fotoğraf dokusu (Poly Haven, CC0; public/textures/).
// Fotoğraf, duvarın şehirdeki yerine göre metreyle ölçülüp döşenir: her binada tuğla aynı boyda durur, resim uzamaz.
// Pencere, çerçeve ve panjurlar fotoğrafla kaplanmaz: pürüzlülük resminin KIRMIZI kanalı duvarda 255, onlarda 0'dır.
// Fotoğraf yüklenemezse duvar, fotoğrafın ortalama renginde düz kalır; oyun bozulmaz.
import * as THREE from 'three';
import { reportError } from '../core/errors.js';
import { isTouch } from '../core/renderer.js';

const BASE = import.meta.env.BASE_URL + 'textures/';
const loader = new THREE.TextureLoader();

// 1 piksellik düz renk; fotoğraf gelene kadar onun yerini tutar
function flatTexture(r, g, b) {
  const t = new THREE.DataTexture(new Uint8Array([r, g, b, 255]), 1, 1);
  t.needsUpdate = true;
  return t;
}

// size: resmin duvarda kapladığı metre · mean: resmin ortalama rengi (doğrusal)
// keepColor: true ise fotoğrafın kendi rengi kalır (tuğla), değilse binanın boya rengi üstüne sadece lekeleri biner
const PLASTER = [.414, .373, .357];
const FINISHES = {
  brick: {
    color: 'brick_color', normal: 'brick_normal', size: 1.4, bump: 1,
    mean: [.284, .136, .081], keepColor: true,
  },
  plaster: { color: 'plaster_color', normal: 'plaster_normal', size: 2.6, mean: PLASTER, strength: 1, bump: .9 },
  smooth: { color: 'plaster_color', normal: 'smoothwall_normal', size: 4.2, mean: PLASTER, strength: .7, bump: .8 },
  concrete: {
    color: 'concrete_color', normal: 'concrete_normal', size: 2.4, bump: 1,
    mean: [.184, .173, .127], strength: 1,
  },
};

const loadedFiles = {};
function load(file, isColor) {
  loadedFiles[file] = loadedFiles[file] || new Promise((resolve, reject) => {
    loader.load(BASE + file + '.jpg', t => {
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.anisotropy = 8;
      t.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
      resolve(t);
    }, undefined, reject);
  });
  return loadedFiles[file];
}

const VERTEX = `#include <begin_vertex>
  vWallPos = (modelMatrix * vec4(position, 1.)).xyz;
  vWallDir = mat3(modelMatrix) * normal;`;

const HEAD = `#include <common>
  uniform sampler2D wallMap, wallBump;
  uniform vec3 wallTone;
  uniform vec3 wallSet; // döşeme boyu, leke gücü, kabartma gücü
  varying vec3 vWallPos, vWallDir;`;

const colorChunk = masked => `#include <map_fragment>
  vec3 wallAbs = abs(vWallDir);
  bool wallFlat = wallAbs.y > .6, wallSide = wallAbs.x > wallAbs.z;
  vec2 wallUv = (wallFlat ? vWallPos.xz : wallSide ? vWallPos.zy : vWallPos.xy) / wallSet.x;
  float wallMask = ${masked ? 'texture2D(roughnessMap, vRoughnessMapUv).r' : '1.'};
  vec3 wallColor = texture2D(wallMap, wallUv).rgb * wallTone;
  // aynı fotoğrafın çok büyütülmüş hâli: tekrar ettiği belli olmasın diye geniş, yumuşak lekeler
  ${isTouch ? '' : 'wallColor *= mix(1., texture2D(wallMap, wallUv * .137 + .31, 1.5).g * wallTone.g, wallSet.y * .45);'}
  // duvarın dibi yoldan sıçrayan çamurla koyulaşır
  wallColor *= mix(1., .78, (1. - smoothstep(.2, 2.4, vWallPos.y)) * wallSet.y);
  diffuseColor.rgb *= mix(vec3(1.), mix(vec3(1.), wallColor, wallSet.y), wallMask);`;

const NORMAL = `#include <normal_fragment_maps>
  vec3 wallN = texture2D(wallBump, wallUv).xyz * 2. - 1.;
  vec3 wallT = wallSide && !wallFlat ? vec3(0., 0., 1.) : vec3(1., 0., 0.);
  vec3 wallB = wallFlat ? vec3(0., 0., 1.) : vec3(0., 1., 0.);
  normal = normalize(normal + mat3(viewMatrix) * (wallT * wallN.x + wallB * wallN.y) * wallSet.z * wallMask);`;

// finish: FINISHES adı · masked: malzemenin pürüzlülük resminde pencereler ayrılmış mı
export function addWallSurface(material, finish, masked) {
  const f = FINISHES[finish], m = f.mean;
  // keepColor'da renk fotoğraftan gelir; ortalaması 1'e çekilmez, hafifçe açılır
  const tone = f.keepColor ? new THREE.Vector3(1.3, 1.3, 1.3) : new THREE.Vector3(1 / m[0], 1 / m[1], 1 / m[2]);
  const uniforms = {
    wallMap: { value: flatTexture(...m.map(v => Math.round(v * 255))) },
    wallBump: { value: flatTexture(128, 128, 255) },
    wallTone: { value: tone },
    wallSet: { value: new THREE.Vector3(f.size, f.strength || 1, f.bump) },
  };
  material.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, uniforms);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWallPos, vWallDir;')
      .replace('#include <begin_vertex>', VERTEX);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', HEAD)
      .replace('#include <map_fragment>', colorChunk(masked));
    if (!isTouch) sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_maps>', NORMAL);
  };
  material.customProgramCacheKey = () => 'duvar' + (masked ? 1 : 0);
  // Telefonda kabartma resmi hiç indirilmez: hem indirme küçülür hem ekran kartı rahatlar
  Promise.all([load(f.color, true), isTouch ? null : load(f.normal, false)]).then(([map, bump]) => {
    uniforms.wallMap.value = map;
    if (bump) uniforms.wallBump.value = bump;
  }).catch(e => reportError('Duvar dokusu yüklenemedi: ' + finish, e));
  return material;
}
