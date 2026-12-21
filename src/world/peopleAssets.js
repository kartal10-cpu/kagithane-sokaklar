// İnsan 3B modelleri: çizgi film karakterlerini (public/models/toon/) ve hareketleri yükler, oyundaki insanlara giydirir ve oynatır.
// Hikâye kişileri toonPeople.js'te, sokaktaki insanlar toonCrowd.js'te. Biri bile yüklenemezse eski Mixamo karakterleri
// (public/models/people/) de indirilip boşluğu doldurur; o da olmazsa oyun kutu insanlarla devam eder.
//
// Nasıl çalışır (kısaca):
// - Her karakter bir "iskelet" (kemikler) ve o iskelete bağlı "deri"den (gövde, gömlek, pantolon...) oluşur.
// - Hareket dosyası (animations.glb) sadece "hangi kemik ne zaman nasıl döner" bilgisini taşır.
//   Bütün karakterlerin kemik adları aynı olduğu için aynı hareket hepsine takılır.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { reportError } from '../core/errors.js';
import { linearColor, randomPick } from '../core/utils.js';
import { CROWD, paintCrowd, pickCrowd } from './toonCrowd.js';
import { TOON_NAMES, TOON_SCALE, dressToon, seatLift } from './toonPeople.js';

// Karakterler: dosya adı ve cinsiyet (yaya seçerken "Abla" kadın, "Amca" erkek olsun diye).
const CHARACTER_LIST = {
  brian:     { gender: 'm', tags: ['casual', 'worker', 'old'] },
  joe:       { gender: 'm', tags: ['office', 'old'] },
  josh:      { gender: 'm', tags: ['office', 'young'] },
  remy:      { gender: 'm', tags: ['casual', 'young', 'worker', 'kid'] },
  kate:      { gender: 'f', tags: ['office', 'casual', 'old'] },
  megan:     { gender: 'f', tags: ['casual', 'young', 'kid'] },
  martha:    { gender: 'f', tags: ['office', 'old'] },
  elizabeth: { gender: 'f', tags: ['casual', 'young'] },
};

// Boyanabilen parçalar: üst (gömlek, ceket) ve alt (pantolon). Parça adları modelden modele değişiyor.
const TOP_PARTS = /^(Shirt|Tops|Suit)$/;
const BOTTOM_PARTS = /^_?(Pants|Bottoms)$/;
const HAIR_PARTS = /^Hair$/;

// Hareket dosyasındaki kalça yüksekliği (Brian'ın iskeleti, santimetre). Başka boydaki iskelete takarken oranlanır.
const REFERENCE_HIPS_HEIGHT = 99.16;

// Oyunun dünyası (kapılar, arabalar, Barış) ~2,05 m boyundaki kutu insanlara göre kurulu; modeller 1,75 m.
// Aynı boya gelsinler diye büyütülür. Herkes birebir aynı boyda olmasın diye ±%3 oynar.
export const MODEL_SCALE = 1.17;

const templates = {};   // isim → { root, gender, tags, clips }
let baseClips = null;   // isim → AnimationClip (walk, idle, run, sit, talk, wave, sittalk)
const tintCache = {};   // "model|parça|renk" → boyanmış malzeme
const liveRigs = new Set();  // sahnede olan modelli insanlar (her karede hareketleri ilerletilir)

export function peopleModelsReady() { return !!baseClips && Object.keys(templates).length > 0; }

// Bir dokunun gri tonlu, aydınlatılmış kopyasını yapar (boyanacak kıyafetler için).
function grayTexture(texture) {
  const img = texture.image;
  const canvas = document.createElement('canvas');
  canvas.width = img.width; canvas.height = img.height;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(img, 0, 0);
  const data = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const p = data.data;
  for (let i = 0; i < p.length; i += 4) {
    // Parlaklığı al, açık tonlara doğru it: boya rengi koyulaşmasın, kumaş kıvrımları kalsın.
    const lum = (p[i] * .3 + p[i + 1] * .59 + p[i + 2] * .11) / 255;
    const v = Math.min(255, (0.55 + lum * 0.6) * 255);
    p[i] = p[i + 1] = p[i + 2] = v;
  }
  ctx.putImageData(data, 0, 0);
  const t = new THREE.CanvasTexture(canvas);
  t.flipY = texture.flipY; t.colorSpace = texture.colorSpace; t.wrapS = texture.wrapS; t.wrapT = texture.wrapT;
  return t;
}

// Hareketi bu iskelete uydurur: kalça kayması boya göre oranlanır, diğer bütün hareket bilgisi ortak kullanılır.
function fitClips(clips, hipsHeight) {
  const own = {};
  for (const [k, c] of Object.entries(clips)) {
    own[k] = new THREE.AnimationClip(c.name, c.duration, c.tracks.map(t => {
      if (t.name !== 'mixamorigHips.position') return t;
      const scaled = t.clone();
      scaled.values = scaled.values.map(v => v * hipsHeight / REFERENCE_HIPS_HEIGHT);
      return scaled;
    }));
  }
  return own;
}

// Çizgi film modellerini yükler; yüklenemeyenlerin sayısını döndürür.
async function loadToonPeople(loader, clips) {
  let missing = 0;
  await Promise.all([...TOON_NAMES, ...Object.keys(CROWD)].map(async (name) => {
    try {
      const root = (await loader.loadAsync(import.meta.env.BASE_URL + 'models/toon/' + name + '.glb')).scene;
      let hipsHeight = REFERENCE_HIPS_HEIGHT;
      root.traverse(o => {
        if (o.name === 'mixamorigHips') hipsHeight = o.position.y;
        if (o.isMesh) { o.castShadow = true; o.material.envMapIntensity = .6; }
      });
      const ownClips = fitClips(clips, hipsHeight);
      const bounds = new THREE.Sphere(new THREE.Vector3(0, hipsHeight * 1.05, 0), hipsHeight * 1.45);
      templates[name] = { root, toon: true, crowd: name in CROWD, tags: [], clips: ownClips, grayMaps: {}, bounds, lift: seatLift(hipsHeight, REFERENCE_HIPS_HEIGHT, ownClips.sit) };
    } catch (error) { missing++; reportError('Çizgi film karakteri yüklenemedi: ' + name, error); }
  }));
  return missing;
}

// Yedek: eski Mixamo karakterleri. Sadece çizgi film modellerinden eksik varsa indirilir.
async function loadMixamoPeople(loader, base, clips) {
  const names = Object.keys(CHARACTER_LIST);
  const chars = await Promise.all(names.map(name => loader.loadAsync(base + name + '.glb')));
  names.forEach((name, i) => {
    const root = chars[i].scene;
    let hips = null;
    // Parça adı → gri doku. (userData'ya koymuyoruz: Three.js kopyalarken userData'yı JSON olarak çoğaltır.)
    const grayMaps = {};
    const grayByMaterial = new Map();
    root.traverse(o => {
      if (o.name === 'mixamorigHips') hips = o;
      if (!o.isMesh) return;
      o.castShadow = true;
      const mat = o.material;
      mat.envMapIntensity = .6;
      if ((TOP_PARTS.test(o.name) || BOTTOM_PARTS.test(o.name) || HAIR_PARTS.test(o.name)) && mat.map) {
        if (!grayByMaterial.has(mat)) grayByMaterial.set(mat, grayTexture(mat.map));
        grayMaps[o.name] = grayByMaterial.get(mat);
      }
    });
    // Ekranda mı diye bakmak için sabit bir "kapsayan küre" (kemik birimiyle; kalça yüksekliğine göre).
    const hipsHeight = hips ? hips.position.y : REFERENCE_HIPS_HEIGHT;
    const bounds = new THREE.Sphere(new THREE.Vector3(0, hipsHeight * .9, 0), hipsHeight * 1.2);
    templates[name] = { root, ...CHARACTER_LIST[name], clips: fitClips(clips, hipsHeight), grayMaps, bounds };
  });
}

// Bütün insan modellerini ve hareketleri yükler. Hata olursa reddetmez: raporlar, oyun kutu insanlarla açılır.
export async function loadPeopleModels() {
  const loader = new GLTFLoader();
  const base = import.meta.env.BASE_URL + 'models/people/';
  try {
    const clips = {};
    for (const c of (await loader.loadAsync(base + 'animations.glb')).animations) clips[c.name] = c;
    if (await loadToonPeople(loader, clips)) await loadMixamoPeople(loader, base, clips);
    baseClips = clips;
  } catch (error) {
    reportError('İnsan modelleri yüklenemedi, kutu insanlar kullanılacak', error);
    for (const k in templates) delete templates[k];
    baseClips = null;
  }
}

// Bir kıyafet parçasını istenen renge boyar (aynı model+parça+renk için malzeme bir kez yapılır).
function tintPart(mesh, modelName, color, grayMap) {
  if (!color || !grayMap) return;
  const key = modelName + '|' + mesh.name + '|' + color;
  if (!tintCache[key]) {
    const m = mesh.material.clone();
    m.map = grayMap;
    m.color = linearColor(color);
    tintCache[key] = m;
  }
  mesh.material = tintCache[key];
}

// Görünüşe (look) göre bir karakter seçer. look.gender: 'm' / 'f' (yoksa ikisi de olur).
function pickTemplate(look) {
  // Hikâye kişileri hep aynı karakterle çıksın diye adını doğrudan verebilir (look.template).
  if (look.toon && templates[look.toon]) return [look.toon, templates[look.toon]];
  if (look.template && templates[look.template]) return [look.template, templates[look.template]];
  const crowd = Object.keys(templates).filter(n => templates[n].crowd);
  if (crowd.length) { const name = pickCrowd(look, crowd); return [name, templates[name]]; }
  let tag = null;
  if (look.kid) tag = 'kid';
  else if (look.scarf || look.hairc === '#cccccc' || look.hairc === '#bbbbbb') tag = 'old';
  else if (look.jacket && look.shirt === '#f2f2f0') tag = 'office';
  else if (look.worker) tag = 'worker';
  else if (look.young) tag = 'young';
  let gender = look.gender || (look.scarf ? 'f' : look.mustache ? 'm' : null);
  const everyone = Object.entries(templates).filter(([, t]) => !t.toon);
  let list = everyone.filter(([, t]) => (!gender || t.gender === gender) && (!tag || t.tags.includes(tag)));
  if (!list.length) list = everyone.filter(([, t]) => !gender || t.gender === gender);
  if (!list.length) list = everyone;
  return randomPick(list);
}

// Başörtüsü: kafa kemiğine takılan örtü (teyzeler için). Ölçüler santimetre (kemik birimi).
// Üç parça: başın üstünü saran kubbe, yüzü açık bırakıp yanları ve enseyi kapatan kısım, boyna inen etek.
let scarfGeometry = null;
function headscarfGeometry() {
  if (scarfGeometry) return scarfGeometry;
  const R = 12, faceGap = .9;  // yüz açıklığının yarı genişliği (radyan)
  const top = new THREE.SphereGeometry(R, 16, 6, 0, Math.PI * 2, 0, Math.PI * .5);
  const sides = new THREE.SphereGeometry(R, 16, 6, Math.PI / 2 + faceGap, Math.PI * 2 - faceGap * 2, Math.PI * .5, Math.PI * .37);
  const neck = new THREE.CylinderGeometry(9.5, 15, 13, 16, 1, true);
  neck.translate(0, -15, -1);
  scarfGeometry = mergeGeometries([top, sides, neck]);
  return scarfGeometry;
}
function addHeadscarf(model, color) {
  let head = null;
  model.traverse(o => { if (o.name === 'mixamorigHead') head = o; });
  if (!head) return;
  const key = 'scarf|' + color;
  const mat = tintCache[key] || (tintCache[key] = new THREE.MeshStandardMaterial({ color: linearColor(color), roughness: .9, side: THREE.DoubleSide }));
  const s = new THREE.Mesh(headscarfGeometry(), mat);
  s.position.set(0, 9.5, -1);  // kafa kemiğinin biraz üstü ve arkası
  s.scale.set(.98, 1.12, 1.08);
  s.castShadow = true;
  head.add(s);
  // saçlar örtünün altından çıkmasın
  model.traverse(o => { if (o.isMesh && HAIR_PARTS.test(o.name)) o.visible = false; });
}

// Görünüşe göre modelli bir insan kurar. Modeller yüklenmemişse null döner (çağıran kutu insanı kullanır).
// Dönen grup eski kutu insanla aynı şekilde kullanılır: ayaklar y=0'da, yüzü +z yönünde.
export function createPersonModel(look = {}) {
  if (!peopleModelsReady()) return null;
  const [name, t] = pickTemplate(look);
  const model = cloneSkinned(t.root);
  const top = look.jacket || look.shirt;
  model.traverse(o => {
    if (!o.isMesh) return;
    // Hareket eden deri için kutu her karede hesaplanmasın: sabit küreyi kullan. Böylece ekran dışındakiler çizilmez.
    o.boundingSphere = t.bounds.clone();
    const gray = t.grayMaps[o.name];
    if (TOP_PARTS.test(o.name)) tintPart(o, name, top, gray);
    else if (BOTTOM_PARTS.test(o.name)) tintPart(o, name, look.pants, gray);
    else if (HAIR_PARTS.test(o.name)) tintPart(o, name, look.hairc, gray);
  });
  if (t.crowd) model.traverse(o => { if (o.isMesh) paintCrowd(o, name, look); });
  else if (t.toon) dressToon(model, look);
  else if (look.scarf) addHeadscarf(model, look.scarf);

  const g = new THREE.Group();
  g.add(model);
  const mixer = new THREE.AnimationMixer(model);
  const actions = {};
  for (const [k, c] of Object.entries(t.clips)) actions[k] = mixer.clipAction(c);
  const meshes = [];
  model.traverse(o => { if (o.isMesh) meshes.push(o); });
  const rig = { toon: !!t.toon, mixer, actions, clips: t.clips, mode: null, current: null, offset: Math.random() * 20, lift: t.lift || 0, root: g, model, meshes, band: -1 };
  // Eski kodun kol/bacak döndürdüğü yerler bozulmasın diye boş "kemik" yerleri (dokunulursa bir şey olmaz).
  const dummy = () => new THREE.Object3D();
  let handR = null;
  const bones = {};
  model.traverse(o => { if (o.name === 'mixamorigRightHand') handR = o; if (o.name.startsWith('mixamorig')) bones[o.name.slice(9)] = o; });
  // Kol kemikleri: omuzdan ele [üst kol, ön kol, el]. Gidon tutarken kullanılır (solveRideArms).
  rig.spine = bones.Spine;
  rig.arms = ['Left', 'Right'].map(s => [bones[s + 'Arm'], bones[s + 'ForeArm'], bones[s + 'Hand']]).filter(a => a.every(Boolean));
  g.userData = { rig, handR, legL: dummy(), legR: dummy(), armL: dummy(), armR: dummy(), kneeL: dummy(), kneeR: dummy(), elbL: dummy(), elbR: dummy(), head: dummy(), hair: null, torso: dummy() };
  // Hikâye kişileri ve Barış (template verilenler) hep aynı boyda; diğerleri ±%3 oynar.
  const s = (look.scale || 1) * MODEL_SCALE * (t.toon ? TOON_SCALE : 1) * (look.toon || look.template ? 1 : 0.97 + Math.random() * 0.06);
  g.scale.set(s, s, s);
  setRigMode(g, 'idle');
  liveRigs.add(rig);
  return g;
}

// Modelli insanın hareketini değiştirir: 'walk', 'idle', 'run', 'sit', 'talk', 'wave', 'sittalk'.
export function setRigMode(g, mode) {
  const rig = g.userData && g.userData.rig;
  if (!rig || rig.mode === mode || !rig.actions[mode]) return;
  if (rig.current) rig.current.stop();
  rig.mode = mode;
  rig.model.position.y = mode === 'sit' || mode === 'sittalk' ? rig.lift : 0;
  rig.current = rig.actions[mode];
  rig.current.reset().play();
  rig.current.time = rig.offset % rig.current.getClip().duration;
  rig.mixer.update(0);
}

// Yürüme: adım "evresi" t'den hesaplanır (eski kutu insandaki gibi). Böylece hızlı yürüyen hızlı adım atar.
// a = 0 ise insan duruyordur; oturan / sohbet eden insanın hareketi bozulmaz.
export function driveRigWalk(g, t, a) {
  const rig = g.userData.rig;
  if (a > 0) {
    // a büyükse (koşarken eski kod .85 verir) koşma hareketi
    setRigMode(g, a >= 0.8 ? 'run' : 'walk');
    const d = rig.current.getClip().duration;
    rig.current.time = ((t / (Math.PI * 2)) % 1 + 1) % 1 * d;
    rig.mixer.update(0);
  } else if (rig.mode === 'walk' || rig.mode === 'run') {
    setRigMode(g, 'idle');
  }
}

// Kutu insana göre ölçülmüş eşyaları (davul, kask, balon…) modele takmak için kap.
// Model büyütüldüğü için kap ters ölçekte durur; eşyanın konumu kutu insandaki gibi kalır.
export function propHolder(g) {
  if (!g.userData.rig) return g;
  let h = g.userData.props;
  if (!h) { h = new THREE.Group(); h.scale.setScalar(1 / g.scale.x); g.add(h); g.userData.props = h; }
  return h;
}

// Oturuş / el sallama bittiğinde modeli normal duruşa döndürür (kutu insanda bir şey yapmaz).
export function resetRigPose(g) { setRigMode(g, 'idle'); setRideVehicle(g, null); }

// ---------- gidonu tutma (motor ve bisiklet) ----------
// Oturan modelin ellerini aracın gidonuna götürür. vehicle.userData.grips yoksa bir şey yapmaz.
export function setRideVehicle(g, vehicle) {
  const rig = g.userData && g.userData.rig;
  if (rig) rig.ride = vehicle && vehicle.userData.grips ? vehicle : null;
}
const ikS = new THREE.Vector3(), ikE = new THREE.Vector3(), ikH = new THREE.Vector3(), ikT = new THREE.Vector3();
const ikDir = new THREE.Vector3(), ikPole = new THREE.Vector3(), ikE2 = new THREE.Vector3(), ikA = new THREE.Vector3(), ikB = new THREE.Vector3();
const ikQ = new THREE.Quaternion(), ikWQ = new THREE.Quaternion(), ikPQ = new THREE.Quaternion(), ikVQ = new THREE.Quaternion();
// Kemiği, dünyadaki "from" yönü "to" yönüne gelecek kadar döndürür.
function aimBone(bone, from, to) {
  ikQ.setFromUnitVectors(from.normalize(), to.normalize());
  bone.getWorldQuaternion(ikWQ);
  bone.parent.getWorldQuaternion(ikPQ);
  bone.quaternion.copy(ikPQ.invert().multiply(ikQ.multiply(ikWQ)));
  bone.updateMatrixWorld(true);
}
// İki kemikli "ters kinematik": eli hedefe koymak için omuz ve dirseğin ne kadar döneceğini hesaplar.
// Dirsek, "pole" yönüne (dışa ve aşağı) doğru bükülür.
function solveArm([arm, fore, hand], target, pole) {
  arm.getWorldPosition(ikS); fore.getWorldPosition(ikE); hand.getWorldPosition(ikH);
  const a = ikS.distanceTo(ikE), b = ikE.distanceTo(ikH);
  ikDir.subVectors(target, ikS);
  const d = Math.min(Math.max(ikDir.length(), 0.01), (a + b) * 0.999);
  ikDir.normalize();
  const cosA = Math.min(1, Math.max(-1, (a * a + d * d - b * b) / (2 * a * d))), sinA = Math.sqrt(1 - cosA * cosA);
  ikPole.copy(pole).addScaledVector(ikDir, -pole.dot(ikDir)).normalize();
  ikE2.copy(ikS).addScaledVector(ikDir, cosA * a).addScaledVector(ikPole, sinA * a);
  aimBone(arm, ikA.subVectors(ikE, ikS), ikB.subVectors(ikE2, ikS));
  fore.getWorldPosition(ikE); hand.getWorldPosition(ikH);
  ikT.copy(ikS).addScaledVector(ikDir, d);
  aimBone(fore, ikA.subVectors(ikH, ikE), ikB.subVectors(ikT, ikE));
  // Bileği düzelt: el ön kolun devamı olsun (oturma hareketindeki kıvrık bilek gidonda tuhaf duruyor)
  hand.quaternion.identity();
  hand.updateMatrixWorld(true);
}
function solveRideArms(rig) {
  const veh = rig.ride;
  if (!veh.parent) { rig.ride = null; return; }
  veh.updateMatrixWorld(true);
  rig.root.updateMatrixWorld(true);
  veh.getWorldQuaternion(ikVQ);
  // Önce gövdeyi öne eğ (bel kemiğini aracın yan ekseni etrafında döndür), sonra kolları uzat.
  const lean = veh.userData.rideLean || 0;
  if (lean && rig.spine) {
    ikQ.setFromAxisAngle(ikA.set(1, 0, 0).applyQuaternion(ikVQ), lean);
    rig.spine.getWorldQuaternion(ikWQ);
    rig.spine.parent.getWorldQuaternion(ikPQ);
    rig.spine.quaternion.copy(ikPQ.invert().multiply(ikQ.multiply(ikWQ)));
    rig.spine.updateMatrixWorld(true);
  }
  rig.arms.forEach((bonesOfArm, i) => {
    const side = i === 0 ? 1 : -1;  // sol kol +x, sağ kol -x
    ikT.fromArray(veh.userData.grips[i]);
    veh.localToWorld(ikT);
    const target = ikT.clone();
    solveArm(bonesOfArm, target, ikPole.set(side * 0.8, -0.6, -0.3).applyQuaternion(ikVQ).clone());
  });
}

// Sağ ele bir eşya (poşet, çanta) takar. Eşyanın ölçüsü metre cinsinden verilir.
export function attachToRightHand(g, object, offsetY = -.15) {
  const hand = g.userData.handR;
  if (!hand) return false;
  // Kemikler santimetre ile çalışıyor (model 0,01 ile küçültülmüş): eşyayı 100 kat büyütüp yerleştir.
  object.scale.multiplyScalar(100);
  // Çizgi film karakterinde eşya parmakların altından sarkar (el kemiğinin +y yönü parmaklara bakar).
  object.position.set(0, (g.userData.rig.toon ? Math.abs(offsetY) + .06 : offsetY) * 100, 0);
  hand.add(object);
  return true;
}

// Sırt çantası gibi eşyaları sırt kemiğine takar: kişiyle birlikte büyür/küçülür ve yürürken gövdeyle sallanır.
// Ölçüler kişinin kendi ölçüsünde (yetişkin boyu); modellerin kemik birimleri farklı olduğu için
// eşya önce kişiye göre yerleştirilir, sonra yerini bozmadan kemiğe aktarılır (attach).
export function attachToBack(g, object, up = 0.02, back = -0.17) {
  return attachToBone(g, object, 'mixamorigSpine2', up, back);
}
// Aynısı, istenen kemiğe (ör. kask için 'mixamorigHead'). Oturma pozu verildiyse önce o uygulanmış olmalı.
export function attachToBone(g, object, boneName, up = 0, back = 0) {
  const rig = g.userData.rig;
  let spine = null;
  rig && rig.model.traverse(o => { if (!spine && o.name === boneName) spine = o; });
  if (!spine) return false;
  g.updateMatrixWorld(true);
  const p = g.worldToLocal(spine.getWorldPosition(new THREE.Vector3()));
  object.position.set(0, p.y + up, p.z + back);
  g.add(object);
  g.updateMatrixWorld(true);
  spine.attach(object);
  return true;
}

// Uzaklık kuşakları: 0 = yakın (gölge düşürür), 1 = orta (gölgesiz), 2 = uzak (çizilmez; sis zaten kapatıyor).
const NEAR = 30, FAR = 95;
const HIDDEN_LAYER = 31;  // core/distanceCulling.js ile aynı "gizli" katman
function setBand(rig, band) {
  if (rig.band === band) return;
  rig.band = band;
  for (const m of rig.meshes) {
    m.castShadow = band === 0;
    m.layers.set(band === 2 ? HIDDEN_LAYER : 0);
  }
}

// Her karede: yürümeyen (duran, oturan, sohbet eden) modelli insanların hareketini ilerletir,
// uzaklığa göre gölgeyi açar/kapatır, çok uzaktakileri gizler. Sahneden çıkarılmış insanları listeden düşer.
const tmpPos = new THREE.Vector3();
export function tickPeopleRigs(dt, px, pz) {
  for (const rig of liveRigs) {
    if (!rig.root.parent) { liveRigs.delete(rig); rig.mixer.stopAllAction(); continue; }
    rig.root.getWorldPosition(tmpPos);
    const d = Math.hypot(tmpPos.x - px, tmpPos.z - pz);
    setBand(rig, d < NEAR ? 0 : d < FAR ? 1 : 2);
    if (rig.mode === 'walk' || rig.mode === 'run' || d > 60) continue;  // yürüyenleri driveRigWalk sürüyor; uzaktakiler donar
    rig.mixer.update(dt);
    if (rig.ride && rig.arms) solveRideArms(rig);  // hareket kolları her karede geri çeker; eller yeniden gidona
  }
}

export function liveRigCount() { return liveRigs.size; }
export function peopleModelTemplates() { return Object.keys(templates).filter(k => !templates[k].toon); }
export function toonModelNames() { return Object.keys(templates).filter(k => templates[k].toon); }
