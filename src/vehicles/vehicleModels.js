// Araç türleri ve 3B modelleri: otomobil, panelvan, motor, polis.
import * as THREE from 'three';
import { linearColor, randomPick, random } from '../core/utils.js';
import { scene } from '../core/renderer.js';
import { materials } from '../world/textures.js';
import { places, signTexture } from '../world/cityBuild.js';
import { createCarMesh, createPerson, carLightMaterials } from '../world/models.js';
import { buildRealVehicle } from '../world/realVehicles.js';
import { carModelsReady } from '../world/vehicleAssets.js';
import { setRigMode, attachToBone, setRideVehicle } from '../world/peopleAssets.js';

// ================= AŞAMA C: araç çeşitleri, trafik ışıkları, yakıt/hasar/tamir, polis =================
export const vehicleSpecs = {
  sedan: { n: 'Araba', max: 27.8, acc: 8, rev: 7, turn: 2, L: 5, rad: .95, fuel: 1, cam: 10.5, camH: 2.3 },
  panelvan: { n: 'Panelvan', max: 23.6, acc: 6, rev: 6, turn: 1.7, L: 4.8, rad: 1.05, fuel: 1.3, cam: 11.5, camH: 2.8 },
  moto: {
    n: 'Motosiklet',
    max: 25,
    acc: 9,
    rev: 3,
    turn: 2.7,
    L: 2.2,
    rad: .5,
    fuel: .45,
    cam: 6.5,
    camH: 1.9,
    moto: true,
  },
  police: { n: 'Polis', max: 27, L: 4.4, rad: .95 },
};
// Aynı türde olup farklı giden araçlar (adına göre). max: tepe hızı m/sn (km/s ÷ 3,6), acc: hızlanma.
// Tür hızları (km/sa): Şahin 100, Doblo 85, PCX 90; adıyla: CG 80, Golf 120. Şehir ~360 m olduğu için düşük tutulur.
export const vehicleSpecsByName = { 'CG 125': { max: 22.2, acc: 8.5 }, 'VW Golf 7': { max: 33.3, acc: 10.5 } };
export const msToKmh = 3.6;

// ---------- araç modelleri ----------
export function addBox(g, w, h, d, mat, x, y, z) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  m.castShadow = true;
  g.add(m);
  return m;
}







export function createMotoMesh(o) {
  const g = new THREE.Group();
  const hex = o.col || randomPick(['#b32b25', '#1f1f1f', '#2a4d8a', '#d9d9d9', '#3a6a3a', '#e0a02a']);
  const col = linearColor(hex);
  // Gerçek model: adında Scooter geçen Honda PCX, Motosiklet geçen CG; adsızlar (trafik) karışık.
  const nm = o.name || '';
  const real = buildRealVehicle(/scooter|pcx/i.test(nm)
    ? 'pcx'
    : /motosiklet|cg|125/i.test(nm)
      ? 'cg'
    : (Math.random() < .5 ? 'pcx' : 'cg'), { color: hex, lights: carLightMaterials() });
  if (real) {
    g.add(real);
  } else {
    const body = new THREE.MeshStandardMaterial({ color: col, roughness: .35, metalness: .5 });
    const dark = materials.dark;
    const wg = places.mwg || (places.mwg = new THREE.CylinderGeometry(.33, .33, .12, 16));
    for (const z of [.72, -.7]) {
      const w = new THREE.Mesh(
        wg,
        places.wm || (places.wm = new THREE.MeshStandardMaterial({ color: 0x151515, roughness: .8 }))
      );
      w.rotation.z = Math.PI / 2;
      w.position.set(0, .33, z);
      w.castShadow = true;
      g.add(w);
    }
    addBox(g, .16, .26, 1.05, dark, 0, .56, 0);
    addBox(g, .34, .24, .5, body, 0, .82, .18);
    addBox(g, .3, .1, .62, new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: .9 }), 0, .86, -.3);
    addBox(g, .26, .18, .42, body, 0, .74, -.62);
    const fk = addBox(g, .06, .75, .06, materials.metal, 0, .72, .6);
    fk.rotation.x = -.35;
    addBox(g, .72, .05, .05, materials.metal, 0, 1.08, .5);
    addBox(g, .18, .12, .4, materials.metal, .09, .42, -.35);
    places.hlm = places.hlm ||
      new THREE.MeshStandardMaterial({ color: 0xfff6dd, emissive: 0xfff1c8, emissiveIntensity: .3 });
    places.tlm = places.tlm ||
      new THREE.MeshStandardMaterial({ color: 0x8a1010, emissive: 0xff2020, emissiveIntensity: .3 });
    const h = new THREE.Mesh(new THREE.BoxGeometry(.2, .16, .06), places.hlm);
    h.position.set(0, .98, .66);
    g.add(h);
    const t = new THREE.Mesh(new THREE.BoxGeometry(.16, .08, .04), places.tlm);
    t.position.set(0, .82, -.84);
    g.add(t);
  }
  if (o.rider) {
    // rider: true → rastgele sürücü; kişi tarifi (npcDefs'teki "o") → o kişi
    const r = createPerson(o.rider !== true ? { ...o.rider, model: true } : {
      jacket: randomPick(['#1f1f1f', '#3a2e24', '#2a3a5a']),
      pants: '#222',
      model: true,
      gender: 'm',
      young: true,
    });
    scene.remove(r);
    const hel = new THREE.Mesh(new THREE.SphereGeometry(.21, 12, 10), new THREE.MeshStandardMaterial({
        color: linearColor(randomPick(['#111', '#b32b25', '#eee', '#2a4d8a'])),
        roughness: .3,
        metalness: .3,
      }));
    hel.position.y = 1.88;
    if (r.userData.rig) hel.scale.setScalar(.85);
    /* çizgi film karakterinde yüz görünsün: önü açık kask */ const toon = r.userData.rig && r.userData.rig.toon;
    if (toon) {
      hel.geometry = new THREE.SphereGeometry(.21, 16, 10, 0, Math.PI * 2, 0, Math.PI * .56);
      hel.geometry.rotateX(-.3);
      hel.material.side = THREE.DoubleSide;
      hel.scale.setScalar(1.03);
    }
    if (!(r.userData.rig && attachToBone(r, hel, 'mixamorigHead', toon ? .2 : .1, toon ? -.02 : 0))) r.add(hel);
    applySeatPose(r);
    setRideVehicle(r, real);
    const st = real && real.userData.seat;
    r.position.set(0, st && r.userData.rig ? st[0] - .7 : .3, st ? st[1] : -.25);
    g.add(r);
  }
  scene.add(g);
  g.userData.L = real ? real.userData.L : 2.1;
  if (real) {
    g.userData.seat = real.userData.seat;
    g.userData.grips = real.userData.grips;
    g.userData.rideLean = real.userData.rideLean;
  }
  return g;
}

export function applySeatPose(p) {
  const u = p.userData;
  if (u.rig) {
    setRigMode(p, 'sit');
    return;
  }
  u.legL.rotation.x = u.legR.rotation.x = -1.35;
  if (u.kneeL) u.kneeL.rotation.x = u.kneeR.rotation.x = 1.2;
  u.legL.rotation.z = .12;
  u.legR.rotation.z = -.12;
  u.armL.rotation.x = u.armR.rotation.x = -1.15;
}

export function createPoliceMesh() {
  if (carModelsReady()) return createModelPolice();
  const g = createCarMesh({ col: '#f4f4f2' });
  const blue = new THREE.MeshStandardMaterial({ color: linearColor('#1f4e9a'), roughness: .5 });
  addBox(g, 1.83, .16, 3.6, blue, 0, .78, 0);
  places.polR = places.polR ||
    new THREE.MeshStandardMaterial({ color: 0x550000, emissive: 0xff1a1a, emissiveIntensity: 0 });
  places.polB = places.polB ||
    new THREE.MeshStandardMaterial({ color: 0x000055, emissive: 0x2a6aff, emissiveIntensity: 0 });
  addBox(g, 1.2, .14, .32, materials.dark, 0, 1.66, -.12);
  addBox(g, .5, .12, .28, places.polR, -.3, 1.76, -.12);
  addBox(g, .5, .12, .28, places.polB, .3, 1.76, -.12);
  const [t] = signTexture('POLİS', '#1f4e9a');
  for (const s of [-1, 1]) {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(1.3, .32), new THREE.MeshBasicMaterial({ map: t }));
    p.position.set(s * .92, .98, -.2);
    p.rotation.y = s * Math.PI / 2;
    g.add(p);
  }
  return g;
}

// Kenney polis modeli + oyunun yanıp sönen tepe lambaları ve POLİS yazısı
function createModelPolice() {
  const g = createCarMesh({ police: true });
  const top = g.userData.top || 1.6;
  places.polR = places.polR ||
    new THREE.MeshStandardMaterial({ color: 0x550000, emissive: 0xff1a1a, emissiveIntensity: 0 });
  places.polB = places.polB ||
    new THREE.MeshStandardMaterial({ color: 0x000055, emissive: 0x2a6aff, emissiveIntensity: 0 });
  addBox(g, .5, .12, .28, places.polR, -.3, top + .04, -.12);
  addBox(g, .5, .12, .28, places.polB, .3, top + .04, -.12);
  const [t] = signTexture('POLİS', '#1f4e9a');
  for (const s of [-1, 1]) {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(1.3, .32), new THREE.MeshBasicMaterial({ map: t }));
    p.position.set(s * .94, top * .42, -.2);
    p.rotation.y = s * Math.PI / 2;
    g.add(p);
  }
  return g;
}

export function createVehicleMesh(type, o) {
  o = o || {};
  if (type === 'panelvan') return createCarMesh({ van: true, col: o.col });
  if (type === 'moto') return createMotoMesh(o);
  if (type === 'police') return createPoliceMesh();
  return createCarMesh(o);
}

export const vehicleNames = {
  sedan: ['Tofaş Şahin', 'Tofaş Doğan', 'Renault Toros', 'Fiat Tempra', 'Opel Astra', 'Eski Sedan'],
  panelvan: ['Ford Transit', 'Fiat Doblo', 'Panelvan'],
  moto: ['Motosiklet 125cc', 'Kurye Motoru', 'Scooter'],
};
