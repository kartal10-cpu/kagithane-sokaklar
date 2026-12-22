// Sokak hayatı: dükkân önünde tabureye oturmuş esnaf, köşelerde simitçi, balkonda oturan/bakan komşular.
// Sadece oyuncunun yakınında belirirler ve uzaklaşınca kaldırılırlar; böylece hıza etkileri azdır.
// Hepsi "yaya" listesine girer, o yüzden yanlarına gidip konuşabilirsin. Yürümezler (custom: true).
import * as THREE from 'three';
import { linearColor, randomPick, random } from '../core/utils.js';
import { randomRange } from '../core/periodic.js';
import { scene } from '../core/renderer.js';
import { roadEdges, sidewalkWidth, districtAt, cityBlocks } from '../world/layout.js';
import { shopFronts } from '../world/cityBuild.js';
import { balconySpots } from '../world/apartmentDetails.js';
import { createPerson } from '../world/models.js';
import { player, pedestrians } from '../core/state.js';
import { edgePosition, randomEdgeNear } from './population.js';
import { applySittingPose } from './routines.js';
import { weather } from '../world/weather.js';
import { isOpen } from '../world/shopHours.js';
import { crewOnDuty, streetCrewTick } from './streetCrew.js';
import { hourOfDay } from '../systems/calendar.js';

const MAX_SHOPKEEPERS = 4, MAX_SIMIT = 2, MAX_BALCONY = 3;
const dist = (x, z) => Math.hypot(x - player.x, z - player.z);

const SHOPKEEPER_LINES = [
  ["Hoş geldin evladım, otur bir çay iç."], ["Bugün iş yok, sinek avlıyoruz."],
  ["Kırk yıldır bu dükkândayım. Mahalle değişti, ben değişmedim."], ["Kira yine arttı. Ben de çaya zam yaptım, kimse gelmedi, geri aldım."],
  ["Akşama maç var, dükkânı erken kapatırım belki."],
];
const SIMIT_LINES = [
  ["Simitler taze abi, fırından yeni çıktı!"], ["Sabahtan beri buradayım, ayaklarım kurudu."],
  ["Susamlı simit, gevrek simit! Gel bak, gel!"], ["Eskiden bu köşede üç simitçi vardı, şimdi bir ben kaldım."],
];
const BALCONY_LINES = [
  ["Evladım, yukarı bak! Akşam bize gel, börek var."], ["Ay şu çamaşırlar kurumadı daha, yine yağmur mu yağacak?"],
  ["Kimin arabası bu, kapının önünü kapatmış yine!"], ["Buradan bütün sokağı görüyorum, kimse benden habersiz geçemez."],
];

function removeAt(i) { scene.remove(pedestrians[i].m); pedestrians.splice(i, 1); }

// Simit arabası: kırmızı gövde, camlı kasa, içinde simitler, iki tekerlek
function createSimitCart() {
  const g = new THREE.Group();
  const mat = c => new THREE.MeshStandardMaterial({ color: linearColor(c), roughness: 0.7 });
  const add = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; g.add(o); return o; };
  add(new THREE.BoxGeometry(0.95, 0.55, 0.6), mat('#b8322a'), 0, 0.75, 0);
  add(new THREE.BoxGeometry(0.9, 0.42, 0.55), new THREE.MeshStandardMaterial({ color: 0xcfe0e8, roughness: 0.1, metalness: 0.3, transparent: true, opacity: 0.45 }), 0, 1.24, 0);
  const simit = new THREE.TorusGeometry(0.1, 0.035, 6, 12), simitMat = mat('#b5772f');
  for (let i = 0; i < 6; i++) { const s = add(simit, simitMat, -0.3 + (i % 3) * 0.3, 1.08 + Math.floor(i / 3) * 0.08, -0.1 + Math.floor(i / 3) * 0.18); s.rotation.x = Math.PI / 2; }
  for (const x of [-0.42, 0.42]) { const w = add(new THREE.CylinderGeometry(0.22, 0.22, 0.06, 12), mat('#2b2d30'), x, 0.22, 0); w.rotation.z = Math.PI / 2; }
  add(new THREE.BoxGeometry(0.04, 0.04, 0.5), mat('#2b2d30'), 0, 0.95, -0.55).rotation.x = 0.3;
  return g;
}

function spawnShopkeeper(h) {
  if (h < 8 || h > 20 || weather.rain > 0.4) return;
  const have = pedestrians.filter(a => a.streetLife === 'esnaf');
  if (have.length >= MAX_SHOPKEEPERS) return;
  const cand = shopFronts.filter(sf => { const d = dist(sf.f.x, sf.f.z); return d > 15 && d < 80 && isOpen(sf.s) && !have.some(a => a.shopFront === sf); });
  if (!cand.length) return;
  const sf = randomPick(cand), f = sf.f;
  const side = random() < 0.5 ? -1 : 1, off = side * (sf.w / 2 - 0.4);
  // vitrinin kenarında, kapıdan uzakta; yola bakar
  const x = f.nz ? f.x + off : f.x + f.nx * 0.9, z = f.nz ? f.z + f.nz * 0.9 : f.z + off;
  const old = random() < 0.6;
  const m = createPerson(old ? { hairc: '#bbbbbb', mustache: random() < 0.7, jacket: randomPick(['#4a3f33', '#3a3a3a', '#5a4a3a']), model: true, gender: 'm' } : { shirt: randomPick(['#f2f2f0', '#7a8f9a', '#5a6a4a']), model: true, gender: 'm' });
  applySittingPose(m);
  const stool = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.15, 0.47, 8), new THREE.MeshStandardMaterial({ color: linearColor(randomPick(['#7a3b2e', '#2e4a7a', '#6b4a2c'])), roughness: 0.8 }));
  // Hazır modelin kalçası biraz daha önde: tabureyi ona göre öne al.
  if (m.userData.rig) stool.position.set(0, 0.345, -0.08); else stool.position.set(0, 0.345, -0.15);
  m.add(stool);
  m.position.set(x, 0.05, z); m.rotation.y = Math.atan2(f.nx, f.nz);
  scene.add(m);
  pedestrians.push({ m, e: roadEdges[0], s: 0, dir: 1, side: 1, v: 0, t: 0, lines: randomPick(SHOPKEEPER_LINES), name: 'Esnaf', pause: 1e9, stay: true, custom: true, streetLife: 'esnaf', shopFront: sf });
}

// Bir nokta gerçek kaldırımda mı (yükseltilmiş blokların içinde)?
function onSidewalk(x, z) {
  return cityBlocks.some(b => x > b.x0 + 0.3 && x < b.x1 - 0.3 && z > b.z0 + 0.3 && z < b.z1 - 0.3);
}

function spawnSimitci(h) {
  if (h < 7 || h > 19 || weather.rain > 0.4) return;
  if (pedestrians.filter(a => a.streetLife === 'simit').length >= MAX_SIMIT || random() > 0.3) return;
  const busy = ['carsi', 'plaza', 'kuyulu', 'dere', 'ihlamur'];
  if (!busy.includes(districtAt(player.x, player.z))) return;
  const e = randomEdgeNear(player.x, player.z, 25, 90);
  if (!e || e.len < 20) return;
  // Kaldırımın bina tarafında durur (yayalar kaldırımın ortasından yürür, içinden geçmesinler).
  const s = randomRange(6, e.len - 6), side = random() < 0.5 ? 1 : -1, lane = side * (e.r.w / 2 + sidewalkWidth * 0.86);
  const p = edgePosition(e, s, 1, lane);
  // Kendisi ve iki yanı (arabanın yeri) gerçek kaldırımda olmalı.
  if (![-1.3, 0, 1.3].every(k => onSidewalk(p.x + p.fx * k, p.z + p.fz * k))) return;
  // yola doğru bakan yön (kaldırımdan yolun ortasına)
  const tx = p.fz * lane, tz = -p.fx * lane;
  const m = createPerson({ cap: randomPick(['#f2f2f0', '#333', undefined]), jacket: randomPick(['#f2f2f0', '#4a3f33']), model: true, gender: 'm' });
  // Araba yanında, kaldırım boyunca durur. Model büyütüldüyse araba onunla büyümesin.
  const cart = createSimitCart(); const k = 1 / m.scale.x;
  cart.scale.setScalar(k); cart.position.set(0.85 * k, 0, 0.1 * k); m.add(cart);
  m.position.set(p.x, 0.16, p.z); m.rotation.y = Math.atan2(tx, tz);
  scene.add(m);
  pedestrians.push({ m, e, s, dir: 1, side, v: 0, t: 0, lines: randomPick(SIMIT_LINES), name: 'Simitçi', pause: 1e9, stay: true, custom: true, streetLife: 'simit' });
}

function spawnBalconyNeighbor(h) {
  if (h < 9 || h > 21 || weather.rain > 0.3) return;
  const have = pedestrians.filter(a => a.streetLife === 'balkon');
  if (have.length >= MAX_BALCONY || random() > 0.4) return;
  // her seferinde birkaç rastgele balkona bak, yakın olanı seç
  for (let k = 0; k < 30; k++) {
    const b = balconySpots[Math.floor(random() * balconySpots.length)];
    if (!b) return;
    const d = dist(b.x, b.z);
    if (d < 12 || d > 60 || have.some(a => a.balcony === b)) continue;
    const old = random() < 0.6;
    // yaşlılar: başörtülü teyze, başı açık teyze ya da amca
    const w = random();
    const m = createPerson(old ? (w < 0.33 ? { scarf: randomPick(['#8a3a4a', '#4a5a8a', '#6a6a3a']), old: true, model: true } : w < 0.66 ? { hairc: '#bbbbbb', gender: 'f', model: true } : { hairc: '#cccccc', mustache: true, model: true }) : { model: true });
    m.position.set(b.x, b.y, b.z); m.rotation.y = Math.atan2(b.nx, b.nz);
    scene.add(m);
    pedestrians.push({ m, e: roadEdges[0], s: 0, dir: 1, side: 1, v: 0, t: 0, lines: randomPick(BALCONY_LINES), name: old ? 'Balkondaki Komşu' : 'Komşu', pause: 1e9, stay: true, custom: true, streetLife: 'balkon', balcony: b });
    return;
  }
}

// Saat, yağmur ya da uzaklık uymayanları kaldır
function cleanup(h) {
  for (let i = pedestrians.length - 1; i >= 0; i--) {
    const a = pedestrians[i];
    if (!a.streetLife) continue;
    const d = dist(a.m.position.x, a.m.position.z);
    let gone = d > 120;
    if (a.streetLife === 'esnaf') gone = gone || h < 8 || h > 20 || weather.rain > 0.4 || !isOpen(a.shopFront.s);
    if (a.streetLife === 'simit') gone = gone || h < 7 || h > 19 || weather.rain > 0.4;
    if (a.streetLife === 'balkon') gone = gone || h < 9 || h > 21 || weather.rain > 0.3;
    if (a.streetLife === 'kose') gone = gone || !crewOnDuty(h);
    if (gone && d > 25) removeAt(i); // oyuncunun gözü önünde birden kaybolmasın
  }
}

// tick.js her yarım saniyede bir çağırır
export function streetLifeTick() {
  if (player.inside) return;
  const h = hourOfDay();
  cleanup(h);
  spawnShopkeeper(h);
  spawnSimitci(h);
  spawnBalconyNeighbor(h);
  streetCrewTick(h);
}
