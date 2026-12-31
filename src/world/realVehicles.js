// Gerçek araç modelleri (Sketchfab, CC BY / CC BY-NC-SA): Tofaş, Doblo, Golf,
// Honda PCX, CG motosiklet. Dosyalar public/models/vehicles/ altında,
// küçültülmüş hâlleri (gltf-transform). Yapanların adları: public/models/vehicles/KAYNAKLAR.txt.
//
// Her model açılışta bir kez yüklenir ve hazırlanır: yönü çevrilir (ön taraf +z), gerçek boyuna
// büyütülür (G katı: oyundaki insanlar da gerçeğin ~1,15 katı), aynı malzemeli parçalar tek parçaya
// birleştirilir (daha az çizim = daha hızlı). Sonra her araç bu hazır kalıptan kopyalanır.
// Yüklenemezse oyun eski arabalarla devam eder.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { reportError } from '../core/errors.js';
import { linearColor } from '../core/utils.js';
import { farMaterial, mergeForDistance } from './farModels.js';

const G = 1.15; // oyun ölçeği

// parts: parça adı → görevi. byMat: malzeme adı → görevi. Görevler:
//  paint (boya), glass (cam), black (siyah plastik), trim (koyu gri plastik), chrome, interior,
//  head (far), tail (stop), amber (sinyal), tire (lastik), rim (jant), wheel (jant+lastik tek parça),
//  frontback (ön yarısı far, arka yarısı stop), drop (sil). Yazılmayan parça kendi malzemesini korur.
const MODELS = {
  sahin: {
    file: 'sahin.glb', length: 4.35, rotY: Math.PI,
    parts: {
      Object_2: 'drop', Object_3: 'tail', Object_4: 'tail', Object_5: 'interior', Object_6: 'amber', Object_7: 'amber',
      Object_8: 'glass', Object_9: 'chrome', Object_10: 'black', Object_11: 'paint', Object_12: 'black', Object_13: 'head',
      Object_14: 'black', Object_15: 'black', Object_16: 'black', Object_17: 'glass', Object_18: 'glass', Object_19: 'black',
      Object_20: 'rim', Object_21: 'tire',
    },
    rearWheels: 2.45, // modelde arka tekerlek yok: ön tekerlekleri bu kadar (gerçek metre) geriye kopyala
  },
  doblo: {
    file: 'doblo.glb', length: 4.16, rotX: -Math.PI / 2,
    parts: {
      object_0_object_0_0: 'black', object_1_object_1_0: 'black', object_2_object_2_0: 'black', object_3_object_3_0: 'interior',
      object_4_object_4_0: 'trim', object_5_object_5_0: 'glass', object_6_object_6_0: 'paint', object_7_object_7_0: 'black',
      object_8_object_8_0: 'frontback', object_9_object_9_0: 'amber', object_10_object_10_0: 'black',
      object_11_object_11_0: 'rim', object_12_object_12_0: 'tire', object_13_object_13_0: 'black',
    },
  },
  golf: {
    file: 'golf.glb', length: 4.26,
    byMat: { CarPaint: 'paint', CarPaint_2: 'paint', Light_glass: 'head', Red_glass: 'tail' },
  },
  pcx: { file: 'pcx.glb', length: 1.92, rotY: -Math.PI / 2, byMat: { Body: 'paint' }, seat: [0.76, -0.12], grip: [0.97, 0.22, 0.27, 0.1] },
  cg: { file: 'cg.glb', length: 1.95, rotY: Math.PI, seat: [0.78, -0.1], grip: [0.9, 0.38, 0.28, 0.35] },
};

const templates = {};
const paintCache = {};
let ready = false;

export function hasRealVehicle(name) { return !!templates[name]; }
export function realVehicleNames() { return Object.keys(templates); }

// Ortak malzemeler (head/tail oyunun gece yanan far malzemeleriyle değiştirilir: buildRealVehicle'a bakın)
const std = (hex, roughness, metalness, extra) => new THREE.MeshStandardMaterial({ color: linearColor(hex), roughness, metalness, ...extra });
let roleMats = null;
function getRoleMats() {
  return roleMats || (roleMats = {
    glass: std('#1a222a', 0.05, 0.6, { transparent: true, opacity: 0.82 }),
    black: std('#151515', 0.7, 0.1),
    trim: std('#3a3c3e', 0.75, 0.1),
    chrome: std('#cfd3d6', 0.2, 1),
    interior: std('#2b2824', 0.9, 0),
    amber: std('#e08a1a', 0.3, 0.1, { emissive: linearColor('#3a1d00') }),
    tire: std('#161616', 0.9, 0),
    rim: std('#b8bcc0', 0.3, 0.9),
    wheel: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.4 }),
    head: std('#fff6dd', 0.2, 0.1),
    tail: std('#8a1010', 0.3, 0.1),
    paint: std('#cccccc', 0.35, 0.45),
  });
}

// Jant+lastik tek parça olan tekerleği boyar: merkeze yakın köşeler jant (gri), dışı lastik (siyah).
function colorWheel(geo) {
  geo.computeBoundingBox();
  const b = geo.boundingBox, s = b.getSize(new THREE.Vector3()), c = b.getCenter(new THREE.Vector3());
  const axis = s.x <= s.y && s.x <= s.z ? 'x' : s.y <= s.z ? 'y' : 'z'; // en ince yön = dingil
  const [u, v] = axis === 'x' ? ['y', 'z'] : axis === 'y' ? ['x', 'z'] : ['x', 'y'];
  const R = Math.max(s[u], s[v]) / 2, pos = geo.attributes.position, col = new Float32Array(pos.count * 3);
  const p = new THREE.Vector3(), rim = linearColor('#b8bcc0'), tire = linearColor('#151515');
  for (let i = 0; i < pos.count; i++) {
    p.fromBufferAttribute(pos, i);
    const r = Math.hypot(p[u] - c[u], p[v] - c[v]);
    const k = r < R * 0.66 ? rim : tire;
    col[i * 3] = k.r; col[i * 3 + 1] = k.g; col[i * 3 + 2] = k.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
}

// Bir köşedeki (sx: sol -1 / sağ 1, sz: ön 1 / arka -1) üçgenlerin sıra numaralarını verir.
function cornerTriangles(geo, sx, sz) {
  const idx = geo.index ? geo.index.array : [...Array(geo.attributes.position.count).keys()];
  const pos = geo.attributes.position, out = [];
  for (let i = 0; i < idx.length; i += 3) {
    const x = pos.getX(idx[i]) + pos.getX(idx[i + 1]) + pos.getX(idx[i + 2]);
    const z = pos.getZ(idx[i]) + pos.getZ(idx[i + 1]) + pos.getZ(idx[i + 2]);
    if (Math.sign(x) === sx && Math.sign(z) === sz) out.push(idx[i], idx[i + 1], idx[i + 2]);
  }
  return out;
}

// Bir parçanın üçgenlerini öne (+z) ve arkaya ayırır: ön yarısı far, arka yarısı stop olur.
function splitFrontBack(geo) {
  const idx = geo.index ? geo.index.array : [...Array(geo.attributes.position.count).keys()];
  const pos = geo.attributes.position, front = [], back = [];
  for (let i = 0; i < idx.length; i += 3) {
    const z = (pos.getZ(idx[i]) + pos.getZ(idx[i + 1]) + pos.getZ(idx[i + 2])) / 3;
    (z > 0 ? front : back).push(idx[i], idx[i + 1], idx[i + 2]);
  }
  // toNonIndexed: kullanılmayan köşeleri atar (yoksa boy ölçümü şaşar)
  return { head: geo.clone().setIndex(front).toNonIndexed(), tail: geo.clone().setIndex(back).toNonIndexed() };
}

// Geometriyi birleştirmeye uygun hâle getirir: sadece konum, normal, uv (ve renk) kalır.
// Her bilgiyi düz 32 bitlik sayı dizisine çevirir. Model dosyasında bazı parçalar sıkıştırılmış ya da
// iç içe (interleaved) dizilerle gelir; türler farklı olunca parçalar tek parçada birleştirilemiyor.
function plainAttribute(a) {
  const n = a.itemSize, arr = new Float32Array(a.count * n);
  const get = [a.getX, a.getY, a.getZ, a.getW];
  for (let i = 0; i < a.count; i++) for (let k = 0; k < n; k++) arr[i * n + k] = get[k].call(a, i);
  return new THREE.BufferAttribute(arr, n);
}
function cleanGeometry(geo, keepColor) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', plainAttribute(geo.attributes.position));
  if (geo.attributes.normal) g.setAttribute('normal', plainAttribute(geo.attributes.normal));
  if (geo.attributes.uv) g.setAttribute('uv', plainAttribute(geo.attributes.uv));
  if (keepColor && geo.attributes.color) g.setAttribute('color', plainAttribute(geo.attributes.color));
  if (geo.index) g.setIndex(geo.index);
  return g;
}

// Modeli hazırlar: yön, boy, parça görevleri, birleştirme. Sonuç: ön +z, taban y=0, metre cinsinden.
function prepare(name, cfg, scene) {
  const holder = new THREE.Group();
  holder.add(scene);
  scene.rotation.set(cfg.rotX || 0, cfg.rotY || 0, 0);
  holder.updateMatrixWorld(true);
  const roles = getRoleMats();

  // 1) Parçaları topla, silinecekleri at, dünya koordinatına çevir.
  const pieces = []; // {geo, role, mat}
  scene.traverse(o => {
    if (!o.isMesh) return;
    const role = (cfg.parts && cfg.parts[o.name]) || (cfg.byMat && cfg.byMat[o.material.name]) || null;
    if (role === 'drop') return;
    const geo = o.geometry.clone().applyMatrix4(o.matrixWorld);
    pieces.push({ geo, role, mat: o.material });
  });

  // 2) Boyutu ölç, gerçek boya getir, ortala, tabanı y=0'a indir.
  const box = new THREE.Box3();
  for (const p of pieces) { p.geo.computeBoundingBox(); box.union(p.geo.boundingBox); }
  const size = box.getSize(new THREE.Vector3()), center = box.getCenter(new THREE.Vector3());
  const k = (cfg.length * G) / size.z;
  const m = new THREE.Matrix4().makeScale(k, k, k).multiply(new THREE.Matrix4().makeTranslation(-center.x, -box.min.y, -center.z));
  for (const p of pieces) p.geo.applyMatrix4(m);

  // 3) Eksik arka tekerlek: modelde bir tarafın arka tekerleği yok. O tarafın ön tekerleğini
  //    (jant ve lastik parçalarından o köşedeki üçgenleri) dingil mesafesi kadar geriye kopyala.
  if (cfg.rearWheels) {
    for (const p of pieces.filter(q => q.role === 'rim' || q.role === 'tire')) {
      for (const sx of [-1, 1]) {
        const front = cornerTriangles(p.geo, sx, 1), rear = cornerTriangles(p.geo, sx, -1);
        if (front.length && rear.length < front.length * 0.2) {
          pieces.push({ geo: p.geo.clone().setIndex(front).toNonIndexed().translate(0, 0, -cfg.rearWheels * G), role: p.role, mat: p.mat });
        }
      }
    }
  }

  // 4) Özel işlemler: tekerlek boyama, far/stop ayırma.
  const final = [];
  for (const p of pieces) {
    if (p.role === 'wheel') colorWheel(p.geo);
    if (p.role === 'frontback') {
      const s = splitFrontBack(p.geo);
      final.push({ geo: s.head, role: 'head' }, { geo: s.tail, role: 'tail' });
      continue;
    }
    final.push(p);
  }

  // 5) Aynı malzemeyi kullananları tek parçada birleştir.
  const groups = new Map();
  for (const p of final) {
    const key = p.role || p.mat.uuid;
    if (!groups.has(key)) groups.set(key, { role: p.role, mat: p.mat, geos: [] });
    groups.get(key).geos.push(cleanGeometry(p.geo, p.role === 'wheel'));
  }
  const root = new THREE.Group();
  for (const grp of groups.values()) {
    let geo = null;
    // Birleştirmek için hepsinde aynı bilgiler olmalı: ortak olmayanları at, sırası olmayana sıra ver.
    const common = ['position', 'normal', 'uv', 'color'].filter(a => grp.geos.every(g => g.attributes[a]));
    for (const g of grp.geos) {
      for (const a of Object.keys(g.attributes)) if (!common.includes(a)) g.deleteAttribute(a);
      if (!g.index) g.setIndex([...Array(g.attributes.position.count).keys()]);
    }
    try { geo = grp.geos.length === 1 ? grp.geos[0] : mergeGeometries(grp.geos, false); }
    catch (error) { reportError('Araç parçaları birleştirilemedi: ' + name, error); }
    if (!geo) reportError('Araç parçaları birleştirilemedi: ' + name, new Error('mergeGeometries null döndü'));
    const list = geo ? [geo] : grp.geos;
    for (const g of list) {
      if (!g.attributes.normal) g.computeVertexNormals();
      const mesh = new THREE.Mesh(g, grp.role ? roles[grp.role] : grp.mat);
      mesh.userData.role = grp.role || null;
      root.add(mesh);
    }
  }
  const finalBox = new THREE.Box3().setFromObject(root);
  const s = finalBox.getSize(new THREE.Vector3());
  addFarParts(root);
  templates[name] = { root, length: s.z, width: s.x, height: s.y, cfg };
}

// Uzaktan görünen hafif hâl: boya, far ve stop kendi malzemesinde, geri kalan her şey tek parçada (farModels.js)
const UNSEEN = /interior|engine|calliper|caliper|badge|logo/i; // uzaktan görünmeyen parçalar
function addFarParts(root) {
  const near = root.children.slice(), rest = [], far = [];
  for (const mesh of near) {
    const role = mesh.userData.role;
    if (['paint', 'head', 'tail'].includes(role)) {
      const copy = mesh.clone();
      copy.userData = { role };
      far.push(copy);
    } else if (role !== 'interior' && !UNSEEN.test(mesh.material.name)) {
      rest.push(mesh);
    }
  }
  if (rest.length) far.push(new THREE.Mesh(mergeForDistance(rest), farMaterial));
  for (const mesh of far) {
    mesh.userData.far = true;
    mesh.visible = false;
    root.add(mesh);
  }
}

// Bütün modelleri yükler. Hata olursa reddetmez: sadece raporlar, oyun eski araçlarla açılır.
// "Işık geçiren cam" (transmission) malzemesi, Three.js'in bütün sahneyi her karede bir kez daha ayrı bir görüntüye
// çizmesine yol açar (ilk görüldüğünde de onlarca yeni program derlenir, oyun donar). Bunun yerine düz yarı saydam cam.
function removeTransmission(root) {
  root.traverse(o => {
    if (!o.isMesh) return;
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
      if (!m || !(m.transmission > 0)) continue;
      m.transmission = 0;
      m.transparent = true;
      m.opacity = Math.min(m.opacity, 0.6);
      m.depthWrite = false;
    }
  });
}

export async function loadRealVehicles() {
  const loader = new GLTFLoader();
  const base = import.meta.env.BASE_URL + 'models/vehicles/';
  await Promise.all(Object.entries(MODELS).map(async ([name, cfg]) => {
    try {
      const gltf = await loader.loadAsync(base + cfg.file);
      removeTransmission(gltf.scene);
      prepare(name, cfg, gltf.scene);
    } catch (error) {
      reportError('Araç modeli yüklenemedi: ' + name, error);
    }
  }));
  ready = Object.keys(templates).length > 0;
}

function paintMaterial(base, color) {
  const key = base.uuid + '|' + color;
  if (!paintCache[key]) { paintCache[key] = base.clone(); paintCache[key].color = linearColor(color); }
  return paintCache[key];
}

// Bir aracı hazır kalıptan kurar. color: boya rengi; lights: [far, stop] malzemeleri (gece yanar).
// Dönen grup: taban y=0, ön +z. userData: L (boy), W (en), top (yükseklik), seat ([oturma yüksekliği, ileri-geri]),
// grips (motorda gidon tutma noktaları: [sol, sağ], her biri [x, y, z]; sürücünün solu +x),
// rideLean (sürücünün gövdesi kaç radyan öne eğilsin). MODELS'teki grip: [yükseklik, ileri, yarı genişlik, eğilme];
// değerler modelin gidon uçlarından ölçüldü (ön yarıda en geniş noktalar, aynalar hariç).
export function buildRealVehicle(name, { color = null, lights = null, shadow = true } = {}) {
  const t = templates[name];
  if (!t) return null;
  const model = t.root.clone(true);
  const meshes = [], farMeshes = [];
  model.traverse(o => {
    if (!o.isMesh) return;
    (o.userData.far ? farMeshes : meshes).push(o);
    o.castShadow = false;  // gölgeyi tickVehicleShadows yakındayken açar
    const role = o.userData.role;
    if (role === 'paint' && color) o.material = paintMaterial(o.material, color);
    else if (!role && color && t.cfg.byMat && t.cfg.byMat[o.material.name] === 'paint') o.material = paintMaterial(o.material, color);
    else if (lights && role === 'head') o.material = lights[0];
    else if (lights && role === 'tail') o.material = lights[1];
  });
  const g = new THREE.Group();
  g.add(model);
  g.userData.L = t.length;
  g.userData.W = t.width;
  g.userData.top = t.height;
  if (t.cfg.seat) g.userData.seat = [t.cfg.seat[0] * G, t.cfg.seat[1] * G];
  if (t.cfg.grip) { const [y, z, w, lean] = t.cfg.grip; g.userData.grips = [[w * G, y * G, z * G], [-w * G, y * G, z * G]]; g.userData.rideLean = lean; }
  if (shadow) shadowVehicles.add({ g, meshes, casters: meshes.filter(isBigPart), farMeshes, on: false, far: false });
  return g;
}

// ---------- gölge sadece yakındaki araçlarda ----------
// Gölge, ekran kartının sahneyi bir kez daha çizmesi demek. Araç modelleri ağır olduğu için
// sadece oyuncuya SHADOW_DIST metreden yakın olanlar gölge düşürür (yarım saniyede bir bakılır).
const SHADOW_DIST = 35;
const FAR_DIST = 38; // bundan uzaktaki araçların hafif hâli çizilir
const shadowVehicles = new Set();
const tmpVehiclePos = new THREE.Vector3();
let shadowTimer = 0;
// Küçük parçanın gölgesi kaportanın gölgesinde kaybolur, çizmeye değmez
function isBigPart(mesh) {
  if (!mesh.geometry.boundingSphere) mesh.geometry.computeBoundingSphere();
  return mesh.geometry.boundingSphere.radius > .55;
}
function inScene(o) { while (o.parent) o = o.parent; return o.isScene; }
export function tickVehicleShadows(dt, px, pz) {
  shadowTimer -= dt;
  if (shadowTimer > 0) return;
  shadowTimer = 0.5;
  for (const v of shadowVehicles) {
    if (!inScene(v.g)) { if (v.seen) shadowVehicles.delete(v); continue; }
    v.seen = true;
    v.g.getWorldPosition(tmpVehiclePos);
    const distance = Math.hypot(tmpVehiclePos.x - px, tmpVehiclePos.z - pz);
    const on = distance < SHADOW_DIST, far = distance > FAR_DIST;
    if (on !== v.on) { v.on = on; for (const m of v.casters) m.castShadow = on; }
    if (far !== v.far) {
      v.far = far;
      for (const m of v.meshes) m.visible = !far;
      for (const m of v.farMeshes) m.visible = far;
    }
  }
}
