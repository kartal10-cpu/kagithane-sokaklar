// Ağaçlar ve sokak eşyaları: 4 tür ağaç (çınar, ıhlamur, servi, genç kaldırım ağacı), sokak lambası, bank,
// çöp kutusu, kaldırım babası, trafik tabelası, yangın musluğu, elektrik dağıtım kutusu.
// Her eşyanın şekli bir kez kodla kurulur, sonra binlerce kopyası tek seferde çizilir (ChunkedInstances).
// Yeni seçimler (ağacın türü, eşyanın yeri) şehrin ortak zarıyla değil, konumdan üretilen kendi zarımızla yapılır;
// böylece şehrin düzeni değişmez.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { linearColor } from '../core/utils.js';
import { makeCanvas } from './textures.js';
import { makeRng } from './apartmentFacades.js';
import { ChunkedInstances } from './chunkedInstances.js';
import { leafCluster, leafTexture } from './treeLeaves.js';

// ---------- şekil kurma yardımcıları ----------
const tmpObj = new THREE.Object3D();

// Bir parçayı (geometri) renk verip yerine koyar. Sonra parçalar tek şekilde birleştirilir.
function part(geo, color, pos, rot, scale) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  tmpObj.position.set(...(pos || [0, 0, 0]));
  tmpObj.rotation.set(...(rot || [0, 0, 0]));
  tmpObj.scale.set(...(scale || [1, 1, 1]));
  tmpObj.updateMatrix();
  g.applyMatrix4(tmpObj.matrix);
  const c = linearColor(color), n = g.attributes.position.count, arr = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { arr[i * 3] = c.r; arr[i * 3 + 1] = c.g; arr[i * 3 + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  return g;
}

// İki nokta arasında silindir (eğri kol ve dallar için)
function rod(a, b, r0, r1, color, seg) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), len = A.distanceTo(B);
  const g = new THREE.CylinderGeometry(r1, r0, len, seg || 6).toNonIndexed();
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize());
  g.applyQuaternion(q);
  const mid = A.add(B).multiplyScalar(0.5);
  g.translate(mid.x, mid.y, mid.z);
  return part(g, color);
}

function merge(parts) { const g = mergeGeometries(parts); g.computeBoundingSphere(); return g; }

// ---------- ağaç türleri ----------
// Her tür: gövde (dallarla birlikte) ve taç (yaprak öbekleri: treeLeaves.js). Ölçüler ağaç büyüklüğü 1 için; her ağaç kendi büyüklüğüyle çarpılır.
const TREE_SPECIES = {
  cinar: { // çınar: kalın, açık renkli gövde, geniş taç
    trunk: () => merge([
      part(new THREE.CylinderGeometry(0.2, 0.32, 3.4, 7), '#8a7c68', [0, 1.7, 0]),
      rod([0, 3.0, 0], [1.1, 4.3, 0.4], 0.12, 0.07, '#8a7c68'),
      rod([0, 3.2, 0], [-1.0, 4.4, -0.5], 0.12, 0.07, '#8a7c68'),
    ]),
    crown: () => merge([
      leafCluster(0, 5.0, 0, 2.1, 0.85, 1, 44, 1.5), leafCluster(1.6, 4.6, 0.6, 1.6, 0.85, 2, 30, 1.4),
      leafCluster(-1.5, 4.7, -0.5, 1.7, 0.85, 3, 32, 1.4), leafCluster(0.4, 5.7, -1.2, 1.5, 0.85, 4, 28, 1.4),
      leafCluster(-0.5, 4.3, 1.4, 1.4, 0.85, 5, 26, 1.3),
    ]),
    tint: 1.05,
  },
  ihlamur: { // ıhlamur: koyu gövde, yuvarlak taç
    trunk: () => merge([part(new THREE.CylinderGeometry(0.15, 0.24, 2.8, 6), '#5a4434', [0, 1.4, 0])]),
    crown: () => merge([
      leafCluster(0, 4.0, 0, 1.9, 1.1, 6, 50, 1.3), leafCluster(0.8, 4.7, 0.3, 1.3, 1.05, 7, 28, 1.2),
      leafCluster(-0.7, 3.7, -0.4, 1.4, 1.05, 8, 30, 1.2),
    ]),
    tint: 1,
  },
  servi: { // servi: uzun, ince, koyu yeşil (park ve cami çevresi)
    trunk: () => merge([part(new THREE.CylinderGeometry(0.1, 0.16, 1.4, 6), '#4a3a2c', [0, 0.7, 0])]),
    crown: () => merge([leafCluster(0, 3.9, 0, 0.95, 3.2, 9, 74, 0.95), leafCluster(0, 6.8, 0, 0.55, 2.2, 10, 26, 0.75)]),
    tint: 0.6,
  },
  genc: { // genç kaldırım ağacı: ince gövde, küçük taç; dibinde demir koruma ve toprak yuvası
    trunk: () => merge([
      part(new THREE.CylinderGeometry(0.06, 0.09, 2.9, 6), '#5d4a39', [0, 1.45, 0]),
      rod([0, 2.5, 0], [0.35, 3.5, 0.15], 0.05, 0.03, '#5d4a39'),
    ]),
    guard: () => merge([
      part(new THREE.BoxGeometry(1.2, 0.03, 1.2), '#3e3328', [0, 0.02, 0]),
      ...[[-0.45, -0.45], [0.45, -0.45], [-0.45, 0.45], [0.45, 0.45]].map(([x, z]) => part(new THREE.BoxGeometry(0.04, 1.1, 0.04), '#2d3033', [x, 0.55, z])),
      part(new THREE.BoxGeometry(0.94, 0.04, 0.04), '#2d3033', [0, 1.05, -0.45]), part(new THREE.BoxGeometry(0.94, 0.04, 0.04), '#2d3033', [0, 1.05, 0.45]),
      part(new THREE.BoxGeometry(0.04, 0.04, 0.94), '#2d3033', [-0.45, 1.05, 0]), part(new THREE.BoxGeometry(0.04, 0.04, 0.94), '#2d3033', [0.45, 1.05, 0]),
    ]),
    crown: () => merge([
      leafCluster(0, 3.4, 0, 1.1, 1.1, 11, 38, 0.95), leafCluster(0.35, 4.1, 0.2, 0.8, 1.05, 12, 22, 0.9),
      leafCluster(-0.4, 3.2, -0.2, 0.75, 1, 13, 20, 0.85),
    ]),
    tint: 1.1,
  },
};

// Yaprakların rengi biraz sarıya çekilir; yoksa gerçek ışıkta plastik yeşili gibi durur
const LEAF_TONE = linearColor('#8c9a4c');

// Yaprak parlamasın: güneşe karşı bakınca yapraklar bembeyaz oluyordu. (Kar eklemesi weather.js'te, önce o çalışır.)
function removeShine(material) {
  const before = material.onBeforeCompile, key = material.customProgramCacheKey();
  material.onBeforeCompile = sh => {
    before.call(material, sh);
    sh.fragmentShader = sh.fragmentShader.replace(
      '#include <lights_physical_fragment>',
      '#include <lights_physical_fragment>\nmaterial.specularColor *= .12;\nmaterial.specularF90 = .12;'
    );
  };
  material.customProgramCacheKey = () => key + 'mat';
}

// Kabuk resmi gövdede uzamasın: çevrede 1, boyda yaklaşık her 1,2 m'de bir tekrar eder
function scaleBark(geo) {
  const uv = geo.attributes.uv, p = geo.attributes.position;
  for (let i = 0; i < uv.count; i++) uv.setY(i, p.getY(i) / 1.2);
  return geo;
}

// Ağacın türünü yerine ve konumuna göre seç
function pickSpecies(x, z, where) {
  const r = makeRng(Math.round(x * 10) * 83492791 ^ Math.round(z * 10) * 2971215073)();
  if (where === 'street') return r < 0.5 ? 'genc' : r < 0.8 ? 'ihlamur' : 'cinar';
  if (where === 'park') return r < 0.35 ? 'cinar' : r < 0.65 ? 'ihlamur' : 'servi';
  return r < 0.4 ? 'ihlamur' : r < 0.65 ? 'servi' : r < 0.85 ? 'cinar' : 'genc';
}

// Ağaçların hangi türde ve hangi parçada olduğunu tutar (halı saha gibi yerlerde ağaç gizlemek için)
let treeParts = null;

// trees: [x, z, büyüklük, yer] listesi. random: şehrin ortak zarı (eski kodla aynı sayıda çağrılır ki düzen kaymasın).
export function buildTrees(scene, trees, materials, random, randomRange, randomPick, addCollider) {
  materials.trunk.vertexColors = true;
  // kabuk resmi daha önce yüklendiyse rengine dokunma (surfaceTextures.js)
  if (!materials.trunk.map) materials.trunk.color.set(0xffffff);
  materials.leaf.vertexColors = true;
  materials.leaf.map = leafTexture;
  materials.leaf.alphaTest = 0.35;
  removeShine(materials.leaf);
  const guardMaterial = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7 });
  const n = trees.length, species = {};
  for (const k in TREE_SPECIES) {
    const sp = TREE_SPECIES[k];
    const trunk = new ChunkedInstances(scaleBark(sp.trunk()), materials.trunk, n), crown = new ChunkedInstances(sp.crown(), materials.leaf, n);
    trunk.castShadow = crown.castShadow = true; trunk.receiveShadow = crown.receiveShadow = true;
    const guard = sp.guard && new ChunkedInstances(sp.guard(), guardMaterial, n);
    const parts = [trunk, crown, guard].filter(Boolean);
    species[k] = { parts, crown, tint: sp.tint };
  }
  const which = new Array(n);
  trees.forEach(([x, z, s, where], i) => {
    // eski koddaki zar çağrıları aynı sırayla: dönüş, sonra iki öbek için (x, z, renk).
    // Yeşil şeritteki ağaçlar sonradan eklendi, şehrin zarını kullanmaz.
    const strip = where === 'strip';
    const rotation = strip ? z : random() * 6;
    const colors = strip ? ['#5d8a3a'] : [];
    for (let k = 0; k < 2 && !strip; k++) { randomRange(-0.5, 0.5); randomRange(-0.5, 0.5); colors.push(randomPick(['#4f7a32', '#5d8a3a', '#46702e', '#6b8f3e', '#3f6a2e'])); }
    const k = pickSpecies(x, z, where), sp = species[k];
    which[i] = k;
    tmpObj.position.set(x, 0.16, z); tmpObj.rotation.set(0, rotation, 0); tmpObj.scale.set(s, s, s); tmpObj.updateMatrix();
    for (const p of sp.parts) p.setMatrixAt(i, tmpObj.matrix);
    sp.crown.setColorAt(i, linearColor(colors[0]).lerp(LEAF_TONE, 0.3).multiplyScalar(sp.tint));
    addCollider({ x0: x - 0.3, x1: x + 0.3, z0: z - 0.3, z1: z + 0.3, h: 3, kind: 'tree' });
    addCollider({ x0: x - 1.5 * s, x1: x + 1.5 * s, z0: z - 1.5 * s, z1: z + 1.5 * s, y0: 2.1 * s, h: 6 * s, kind: 'crown', cam: true });
  });
  for (const k in species) for (const p of species[k].parts) p.addTo(scene);
  treeParts = { species, which };
}

// Bir alandaki ağaçları gizle (ör. halı saha kurulunca)
export function hideTreesInArea(trees, x0, x1, z0, z1) {
  if (!treeParts) return;
  const Z = new THREE.Matrix4().makeScale(0, 0, 0), touched = new Set();
  trees.forEach(([x, z], i) => {
    if (x > x0 && x < x1 && z > z0 && z < z1) {
      const sp = treeParts.species[treeParts.which[i]];
      for (const p of sp.parts) p.setMatrixAt(i, Z);
      touched.add(sp);
    }
  });
  for (const sp of touched) for (const p of sp.parts) p.update();
}

// ---------- sokak lambası ve bank ----------
function lampPoleGeometry() {
  const c = '#4d5257';
  return merge([
    part(new THREE.CylinderGeometry(0.17, 0.22, 0.6, 8), c, [0, 0.3, 0]),
    part(new THREE.CylinderGeometry(0.06, 0.1, 5.9, 7), c, [0, 2.95, 0]),
    rod([0, 5.8, 0], [0, 6.2, 0.35], 0.06, 0.055, c),
    rod([0, 6.2, 0.35], [0, 6.36, 0.8], 0.055, 0.05, c),
    rod([0, 6.36, 0.8], [0, 6.32, 1.12], 0.05, 0.05, c),
  ]);
}
function lampHeadGeometry() { return merge([part(new THREE.BoxGeometry(0.34, 0.12, 0.62), '#ffffff', [0, 6.24, 1.15])]); }

export function buildLamps(scene, lamps, materials) {
  const poles = new ChunkedInstances(lampPoleGeometry(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, metalness: 0.6 }), lamps.length);
  const heads = new ChunkedInstances(lampHeadGeometry(), materials.lamp, lamps.length);
  // kol yolu gösterir: 'n' kenarında -z, 's' +z, 'w' -x, 'e' +x yönüne
  const yaw = { n: Math.PI, s: 0, w: -Math.PI / 2, e: Math.PI / 2 };
  lamps.forEach(([x, z, f], i) => {
    tmpObj.position.set(x, 0.16, z); tmpObj.rotation.set(0, yaw[f], 0); tmpObj.scale.set(1, 1, 1); tmpObj.updateMatrix();
    poles.setMatrixAt(i, tmpObj.matrix); heads.setMatrixAt(i, tmpObj.matrix);
  });
  poles.castShadow = true;
  poles.addTo(scene); heads.addTo(scene);
}

function benchWoodGeometry() {
  const w = '#8a5a3a';
  return merge([
    ...[-0.16, 0, 0.16].map(z => part(new THREE.BoxGeometry(1.8, 0.05, 0.13), w, [0, 0.45, z])),
    ...[0.66, 0.84].map(y => part(new THREE.BoxGeometry(1.8, 0.11, 0.04), w, [0, y, -0.27], [-0.15, 0, 0])),
  ]);
}
function benchIronGeometry() {
  const m = '#2b2d30';
  return merge([-0.75, 0.75].flatMap(x => [
    part(new THREE.BoxGeometry(0.06, 0.45, 0.06), m, [x, 0.22, 0.18]),
    part(new THREE.BoxGeometry(0.06, 0.95, 0.06), m, [x, 0.47, -0.24], [-0.15, 0, 0]),
    part(new THREE.BoxGeometry(0.06, 0.05, 0.5), m, [x, 0.42, -0.02]),
  ]));
}

// benches: [x, z, açı, merkezX, merkezZ] — bank yüzünü merkeze (çeşme, gölet) döner
export function buildBenches(scene, benches) {
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 });
  const wood = new ChunkedInstances(benchWoodGeometry(), mat, benches.length), iron = new ChunkedInstances(benchIronGeometry(), mat, benches.length);
  benches.forEach(([x, z, a, cx, cz], i) => {
    const facing = cx !== undefined ? Math.atan2(cx - x, cz - z) : a;
    tmpObj.position.set(x, 0.18, z); tmpObj.rotation.set(0, facing, 0); tmpObj.scale.set(1, 1, 1); tmpObj.updateMatrix();
    wood.setMatrixAt(i, tmpObj.matrix); iron.setMatrixAt(i, tmpObj.matrix);
  });
  wood.castShadow = iron.castShadow = true;
  wood.addTo(scene); iron.addTo(scene);
}

// ---------- küçük sokak eşyaları ----------
const PROP_SHAPES = {
  // belediye çöp kutusu: yeşil gövde, koyu kapak
  bin: () => merge([
    part(new THREE.CylinderGeometry(0.26, 0.23, 0.85, 10), '#46684f', [0, 0.43, 0]),
    part(new THREE.CylinderGeometry(0.28, 0.28, 0.08, 10), '#2e3a33', [0, 0.89, 0]),
    part(new THREE.CylinderGeometry(0.265, 0.265, 0.06, 10), '#c9c6b8', [0, 0.66, 0]),
  ]),
  // kaldırım babası: koyu direk, üstünde beyaz şerit
  bollard: () => merge([
    part(new THREE.CylinderGeometry(0.07, 0.09, 0.8, 6, 1, true), '#3a3d40', [0, 0.4, 0]),
    part(new THREE.CylinderGeometry(0.075, 0.075, 0.08, 6), '#e8e6e0', [0, 0.68, 0]),
  ]),
  // yangın musluğu: kırmızı gövde, yan ağızlar
  hydrant: () => merge([
    part(new THREE.CylinderGeometry(0.12, 0.15, 0.6, 8), '#b8322a', [0, 0.3, 0]),
    part(new THREE.CylinderGeometry(0.08, 0.13, 0.14, 8), '#9c2a23', [0, 0.67, 0]),
    part(new THREE.BoxGeometry(0.38, 0.08, 0.08), '#c9c6b8', [0, 0.45, 0]),
  ]),
  // elektrik dağıtım kutusu: gri dolap, sarı uyarı etiketi
  elecBox: () => merge([
    part(new THREE.BoxGeometry(0.9, 1.3, 0.45), '#a9aca6', [0, 0.65, 0]),
    part(new THREE.BoxGeometry(0.98, 0.06, 0.53), '#8d908a', [0, 1.33, 0]),
    part(new THREE.BoxGeometry(0.2, 0.2, 0.01), '#e8c33a', [0, 0.95, 0.23]),
    part(new THREE.BoxGeometry(0.01, 1.1, 0.01), '#6f726c', [0, 0.65, 0.23]),
  ]),
  signPole: () => merge([part(new THREE.CylinderGeometry(0.035, 0.035, 2.5, 6), '#8f9499', [0, 1.25, 0])]),
  signBack: () => merge([part(new THREE.CircleGeometry(0.32, 16), '#8f9499', [0, 2.3, 0.045], [0, Math.PI, 0])]),
};

// Tabela yüzleri: kodla çizilmiş resimler (DUR ve PARK YASAK)
function signTexture(kind) {
  const c = makeCanvas(128, 128, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    if (kind === 'dur') {
      g.fillStyle = '#fff'; g.beginPath();
      for (let i = 0; i < 8; i++) { const a = Math.PI / 8 + i * Math.PI / 4; g.lineTo(64 + Math.cos(a) * 62, 64 + Math.sin(a) * 62); }
      g.fill(); g.fillStyle = '#c62a22'; g.beginPath();
      for (let i = 0; i < 8; i++) { const a = Math.PI / 8 + i * Math.PI / 4; g.lineTo(64 + Math.cos(a) * 56, 64 + Math.sin(a) * 56); }
      g.fill(); g.fillStyle = '#fff'; g.font = 'bold 40px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('DUR', 64, 66);
    } else {
      g.fillStyle = '#c62a22'; g.beginPath(); g.arc(64, 64, 62, 0, 7); g.fill();
      g.fillStyle = '#2a5db0'; g.beginPath(); g.arc(64, 64, 48, 0, 7); g.fill();
      g.strokeStyle = '#c62a22'; g.lineWidth = 13; g.beginPath(); g.moveTo(30, 30); g.lineTo(98, 98); g.stroke();
    }
  });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

// edges: [ax, az, bx, bz, kenar, bölge türü] — her blok kenarı (kaldırımın yol tarafı)
// avoid: ağaç ve lamba konumları; eşyalar bunlara çok yakın konmaz.
export function buildStreetFurniture(scene, edges, avoid) {
  const cell = 4, taken = new Map();
  const key = (x, z) => Math.floor(x / cell) + ',' + Math.floor(z / cell);
  const mark = (x, z) => { const k = key(x, z); (taken.get(k) || taken.set(k, []).get(k)).push([x, z]); };
  const free = (x, z, r) => {
    for (let gx = -1; gx <= 1; gx++) for (let gz = -1; gz <= 1; gz++) {
      const list = taken.get((Math.floor(x / cell) + gx) + ',' + (Math.floor(z / cell) + gz));
      if (list) for (const [px, pz] of list) if (Math.hypot(px - x, pz - z) < r) return false;
    }
    return true;
  };
  for (const [x, z] of avoid) mark(x, z);

  const spots = { bin: [], bollard: [], hydrant: [], elecBox: [], dur: [], park: [] };
  for (const [ax, az, bx, bz, f] of edges) {
    const len = Math.hypot(bx - ax, bz - az);
    if (len < 24) continue;
    const nx = f === 'w' ? 1 : f === 'e' ? -1 : 0, nz = f === 'n' ? 1 : f === 's' ? -1 : 0;
    const face = Math.atan2(-nx, -nz); // yola bakan yön
    const at = (s, d) => [ax + (bx - ax) * s / len + nx * d, az + (bz - az) * s / len + nz * d];
    const rng = makeRng(Math.round(ax * 10) * 19349663 ^ Math.round(az * 10) * 83492791 ^ (f.charCodeAt(0) * 7919));
    const put = (type, s, d, r) => { const [x, z] = at(s, d); if (!free(x, z, r)) return false; mark(x, z); spots[type].push([x, z, face]); return true; };

    // köşelerde babalar 
    if (rng() < 0.55) for (const from of [3.5, len - 3.5]) for (let k = 0; k < 4; k++) put('bollard', from === 3.5 ? from + k * 1.5 : from - k * 1.5, 0.35, 0.6);
    // köşe tabelası
    if (rng() < 0.45) put(rng() < 0.45 ? 'dur' : 'park', 10, 0.45, 1.2);
    // çöp kutuları
    for (let s = 14 + rng() * 10; s < len - 12; s += 38 + rng() * 20) put('bin', s, 0.6, 1.5);
    if (rng() < 0.28) put('hydrant', 18 + rng() * (len - 36), 0.45, 1.5);
    if (rng() < 0.22) put('elecBox', 16 + rng() * (len - 32), 0.7, 2);
    if (rng() < 0.15) put('park', len / 2 + 6, 0.45, 1.2);
  }

  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.25 });
  const place = (geo, list, material, shadow) => {
    if (!list.length) return;
    const inst = new ChunkedInstances(geo, material, list.length);
    list.forEach(([x, z, rot], i) => { tmpObj.position.set(x, 0.16, z); tmpObj.rotation.set(0, rot, 0); tmpObj.scale.set(1, 1, 1); tmpObj.updateMatrix(); inst.setMatrixAt(i, tmpObj.matrix); });
    inst.castShadow = !!shadow; inst.receiveShadow = true;
    inst.addTo(scene);
  };
  place(PROP_SHAPES.bin(), spots.bin, mat, true);
  place(PROP_SHAPES.bollard(), spots.bollard, mat, false);
  place(PROP_SHAPES.hydrant(), spots.hydrant, mat, false);
  place(PROP_SHAPES.elecBox(), spots.elecBox, mat, true);
  const signs = spots.dur.concat(spots.park);
  place(PROP_SHAPES.signPole(), signs, mat, false);
  place(PROP_SHAPES.signBack(), signs, mat, false);
  const face = new THREE.PlaneGeometry(0.64, 0.64); face.translate(0, 2.3, 0.06);
  for (const type of ['dur', 'park']) place(face, spots[type], new THREE.MeshStandardMaterial({ map: signTexture(type), alphaTest: 0.5, roughness: 0.5 }), false);
  return { bins: spots.bin.length, bollards: spots.bollard.length, signs: signs.length, hydrants: spots.hydrant.length, boxes: spots.elecBox.length };
}
