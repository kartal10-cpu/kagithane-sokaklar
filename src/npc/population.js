// Park etmiş arabalar, yaya ve trafik kalabalığının oluşturulması.
import { random } from '../core/utils.js';
import { scene } from '../core/renderer.js';
import { roadEdges } from '../world/layout.js';
import { aiCars, player, parkedCars, pedestrians, clockMinutes } from '../core/state.js';
import { quality, initVehicle, spawnAiCar, spawnParkedNear, spawnPedestrian, createVehicleMesh } from '../game.js';

// ---------------- traffic & pedestrians ----------------
// Görev arabası konacak yerdeki sıradan park etmiş arabaları kaldırır; yoksa iki araba iç içe girer.
export function clearParkingSpot(x, z) {
  for (let i = parkedCars.length - 1; i >= 0; i--) {
    const c = parkedCars[i];
    if (c.keep || c === player.car || Math.hypot(c.x - x, c.z - z) > 6.5) continue;
    scene.remove(c.m);
    parkedCars.splice(i, 1);
  }
}

export function makeParkedCar(x, z, h, o) {
  o = o || {};
  const m = createVehicleMesh(o.type || 'sedan', o);
  const c = { m, x, z, h, v: 0, pitch: 0, name: o.name || 'Araba' };
  m.position.set(x, 0, z);
  m.rotation.y = h;
  initVehicle(c, o);
  parkedCars.push(c);
  return c;
}

export const nightFactor = () => {
  const h = (clockMinutes / 60) % 24;
  return h < 5.5 || h > 20.5 ? 1 : h < 7 ? (7 - h) / 1.5 : h > 19 ? (h - 19) / 1.5 : 0;
};

export function edgePosition(e, s, dir, lane) {
  const A = e.A, B = e.B;
  const dx = (B.x - A.x) / e.len, dz = (B.z - A.z) / e.len;
  const fx = dx * dir, fz = dz * dir;
  const x = A.x + dx * s, z = A.z + dz * s;
  return { x: x - fz * lane, z: z + fx * lane, fx, fz };
}

export function randomEdgeNear(x, z, rmin, rmax, flt) {
  for (let k = 0; k < 25; k++) {
    const e = roadEdges[Math.floor(random() * roadEdges.length)];
    if (flt && !flt(e)) continue;
    const mx = (e.A.x + e.B.x) / 2, mz = (e.A.z + e.B.z) / 2;
    const d = Math.hypot(mx - x, mz - z);
    if (d > rmin && d < rmax) return e;
  }
  return null;
}

export const pedestrianLines = [
  ["Abi saat kaç? ...Eyvallah."],
  ["Bu mahallede herkes herkesi tanır. Sen Yusuf'un kefili değil misin? İçeriden çıkmışsın, geçmiş olsun. Zayıflamışsın."],
  ["Kira yine artmış. Ev sahibi arada bir de selam söylüyor."],
  ["Yusuf'u arıyorlar. Adam dün bana selam verdi. Yok yok, geçen aydı o."],
  ["Kafa yapma bilader, maç var bu akşam."],
  ["Evladım, iyi günler. Kendine dikkat et."],
  ["Çınaraltı'nda çay hâlâ beş lira. Başka yerde bulamazsın."],
  ["Makbuz Sabri'den simit almıştım, simidi taksite bağladı."],
  ["Ortabayır'da balık tutan çocuklar var hâlâ, inanır mısın?"],
  ["Bu gece meydanda konser varmış, sen de gel."],
  ["Usta yarın gel dedi, üç gündür yarın olmadı. Bu mahallede her şey gecikir zaten."],
];

export function updatePopulation() {
  const nk = nightFactor();
  for (let i = aiCars.length - 1; i >= 0; i--) {
    const a = aiCars[i];
    if (!a.chase && Math.hypot(a.m.position.x - player.x, a.m.position.z - player.z) > 360) {
      scene.remove(a.m);
      aiCars.splice(i, 1);
    }
  }
  if (aiCars.length < (17 - nk * 9) * quality.pop) {
    const e = randomEdgeNear(player.x, player.z, 80, 300);
    if (e) {
      spawnAiCar(e);
    }
  }
  for (let i = pedestrians.length - 1; i >= 0; i--) {
    const a = pedestrians[i];
    if (Math.hypot(a.m.position.x - player.x, a.m.position.z - player.z) > 200) {
      scene.remove(a.m);
      pedestrians.splice(i, 1);
    }
  }
  spawnPedestrian();
  for (let i = parkedCars.length - 1; i >= 0; i--) {
    const c = parkedCars[i];
    if (c.keep || c === player.car) continue;
    if (Math.hypot(c.x - player.x, c.z - player.z) > 240) {
      scene.remove(c.m);
      parkedCars.splice(i, 1);
    }
  }
  spawnParkedNear();
}
