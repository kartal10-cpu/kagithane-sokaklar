// Araç türleri ve 3B modelleri: otomobil, motor, otobüs, dolmuş, polis.
import * as THREE from 'three';
import { linearColor, randomPick, random } from '../core/utils.js';
import { scene } from '../core/renderer.js';
import { materials } from '../world/textures.js';
import { places, signTexture } from '../world/cityBuild.js';
import { createCarMesh, createPerson, carLightMaterials } from '../world/models.js';
import { buildRealVehicle } from '../world/realVehicles.js';
import { carModelsReady } from '../world/vehicleAssets.js';
import { setRigMode, attachToBone, setRideVehicle } from '../world/peopleAssets.js';

// ================= AŞAMA C: araç çeşitleri, trafik ışıkları, yakıt/hasar/tamir, toplu taşıma, polis =================
export const vehicleSpecs = {
  sedan: { n: 'Araba', max: 38.9, acc: 9.5, rev: 7, turn: 2, L: 5, rad: .95, fuel: 1, cam: 10.5, camH: 2.3 },
  taxi: { n: 'Taksi', max: 38.9, acc: 9.5, rev: 7, turn: 2, L: 5, rad: .95, fuel: 1, cam: 10.5, camH: 2.3 },
  panelvan: { n: 'Panelvan', max: 36.1, acc: 7, rev: 6, turn: 1.7, L: 4.8, rad: 1.05, fuel: 1.3, cam: 11.5, camH: 2.8 },
  moto: {
    n: 'Motosiklet',
    max: 30.6,
    acc: 12,
    rev: 3,
    turn: 2.7,
    L: 2.2,
    rad: .5,
    fuel: .45,
    cam: 6.5,
    camH: 1.9,
    moto: true,
  },
  bisiklet: {
    n: 'Bisiklet',
    max: 12.5,
    acc: 5.5,
    rev: 2,
    turn: 2.6,
    L: 2,
    rad: .3,
    fuel: 0,
    cam: 6,
    camH: 1.8,
    moto: true,
    bike: true,
  },
  dolmus: { n: 'Dolmuş', max: 20, acc: 6, rev: 5, turn: 1.5, L: 6.8, rad: 1.1, fuel: 1.4, cam: 12, camH: 3 },
  bus: { n: 'Otobüs', L: 13.8, rad: 1.3 },
  police: { n: 'Polis', max: 27, L: 4.4, rad: .95 },
};
// Aynı türde olup farklı giden araçlar (adına göre). max: tepe hızı m/sn (km/s ÷ 3,6), acc: hızlanma.
// Tür hızları: Şahin/taksi 140, Doblo 130, PCX 110, bisiklet 45 km/s.
export const vehicleSpecsByName = { 'CG 125': { max: 27.8, acc: 11 }, 'VW Golf 7': { max: 50, acc: 13 } };
export const msToKmh = 3.6;

// ---------- araç modelleri ----------
export function addBox(g, w, h, d, mat, x, y, z) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  m.castShadow = true;
  g.add(m);
  return m;
}

export const wheelAssets = () => {
  places.wg = places.wg || new THREE.CylinderGeometry(.34, .34, .24, 14);
  places.wm = places.wm || new THREE.MeshStandardMaterial({ color: 0x151515, roughness: .8 });
  return [places.wg, places.wm];
};

export function addWheels(g, xs, zs, r) {
  const [wg, wm] = wheelAssets();
  for (const x of xs) {
    for (const z of zs) {
      const w = new THREE.Mesh(wg, wm);
      w.rotation.z = Math.PI / 2;
      w.position.set(x, r || .34, z);
      if (r) w.scale.set(r / .34, 1, r / .34);
      g.add(w);
    }
  }
}

export function addLights(g, L, y, wd) {
  for (const x of [-wd, wd]) {
    const h = new THREE.Mesh(new THREE.BoxGeometry(.32, .14, .04), places.hlm);
    h.position.set(x, y, L / 2 + .01);
    g.add(h);
    const r = new THREE.Mesh(new THREE.BoxGeometry(.3, .12, .04), places.tlm);
    r.position.set(x, y, -L / 2 - .01);
    g.add(r);
  }
}

// Bisiklet: iki ince tekerlek, boru gövde, sele ve gidon. Motor, far, yakıt yok.
export function createBikeMesh(o) {
  const real = buildRealVehicle('bisiklet');
  if (real) {
    const g = new THREE.Group();
    g.add(real);
    scene.add(g);
    g.userData.L = real.userData.L;
    g.userData.seat = real.userData.seat;
    g.userData.grips = real.userData.grips;
    g.userData.rideLean = real.userData.rideLean;
    return g;
  }
  const g = new THREE.Group();
  const frame = new THREE.MeshStandardMaterial({
    color: linearColor(o.col || '#2a6db0'),
    roughness: .4,
    metalness: .4,
  });
  const tire = places.bikeTire ||
    (places.bikeTire = new THREE.MeshStandardMaterial({ color: 0x151515, roughness: .85 }));
  const wg = places.bikeWheel || (places.bikeWheel = new THREE.TorusGeometry(.32, .035, 6, 18));
  for (const z of [.55, -.55]) {
    const w = new THREE.Mesh(wg, tire);
    w.rotation.y = Math.PI / 2;
    w.position.set(0, .35, z);
    w.castShadow = true;
    g.add(w);
    addBox(g, .04, .04, .04, materials.metal, 0, .35, z);
  }
  const tube = (len, x, y, z, rx) => {
    const b = addBox(g, .045, len, .045, frame, x, y, z);
    b.rotation.x = rx;
    return b;
  };
  tube(.62, 0, .62, .02, 1.15);
  tube(.5, 0, .55, -.28, -.35);
  tube(.52, 0, .55, .42, -.3);
  tube(.42, 0, .38, -.3, 1.4);
  addBox(g, .16, .06, .26, new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: .9 }), 0, .86, -.3);
  addBox(g, .05, .3, .05, materials.metal, 0, .86, .5);
  addBox(g, .6, .04, .04, materials.metal, 0, 1.02, .5);
  scene.add(g);
  g.userData.L = 1.8;
  return g;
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
    const r = createPerson({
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

// İETT otobüsü (Mercedes Citaro modeli): beyaz gövde, yanlarda hattın renginde şerit, önde hat tabelası, yanda İETT ve hat numarası.
function createRealBus(line) {
  const real = buildRealVehicle('otobus', { color: '#f4f4f0', lights: carLightMaterials() });
  if (!real) return null;
  const g = new THREE.Group();
  g.add(real);
  const L = real.userData.L, hw = real.userData.W / 2 + .015;
  const band = new THREE.MeshStandardMaterial({ color: linearColor(line.col), roughness: .5 });
  for (const s of [-1, 1]) {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(L * .8, .2), band);
    p.position.set(s * hw, 1.22, -.2);
    p.rotation.y = s * Math.PI / 2;
    g.add(p);
    const sd = new THREE.Mesh(
      new THREE.PlaneGeometry(3.2, .5),
      new THREE.MeshBasicMaterial({ map: signTexture('İETT · HAT ' + line.id, line.col)[0] })
    );
    sd.position.set(s * hw, 1.3, 1.2 * s);
    sd.rotation.y = s * Math.PI / 2;
    g.add(sd);
  }
  const [t] = signTexture(line.id + ' · ' + line.short, '#111');
  const sg = new THREE.Mesh(
    new THREE.PlaneGeometry(2.1, .38),
    new THREE.MeshBasicMaterial({ map: t, color: 0xffc84a })
  );
  sg.position.set(0, 3.05, L / 2 + .04);
  g.add(sg);
  scene.add(g);
  g.userData.L = L;
  return g;
}

export function createBusMesh(line) {
  const real = createRealBus(line);
  if (real) return real;
  const g = new THREE.Group();
  const L = 11, W = 2.5;
  const col = linearColor(line.col);
  const body = new THREE.MeshStandardMaterial({ color: linearColor('#efefe9'), roughness: .45, metalness: .2 });
  const band = new THREE.MeshStandardMaterial({ color: col, roughness: .5 });
  addBox(g, W, 2.6, L, body, 0, 1.65, 0);
  addBox(g, W + .02, .35, L + .02, band, 0, .75, 0);
  addBox(g, W + .03, .9, L - 1.6, materials.glass, 0, 2.15, -.5);
  addBox(g, W - .2, 1.1, .06, materials.glass, 0, 2.05, L / 2 + .01);
  addBox(g, 1.6, .3, 2.4, body, 0, 3.1, -1.2);
  const [t] = signTexture(line.id + ' · ' + line.short, '#111');
  const sg = new THREE.Mesh(new THREE.PlaneGeometry(2, .36), new THREE.MeshBasicMaterial({ map: t, color: 0xffc84a }));
  sg.position.set(0, 2.78, L / 2 + .03);
  g.add(sg);
  const sd = new THREE.Mesh(
    new THREE.PlaneGeometry(3.2, .5),
    new THREE.MeshBasicMaterial({ map: signTexture('HAT ' + line.id, line.col)[0] })
  );
  sd.position.set(W / 2 + .02, 1.2, 1.5);
  sd.rotation.y = Math.PI / 2;
  g.add(sd);
  const sd2 = sd.clone();
  sd2.position.x = -W / 2 - .02;
  sd2.rotation.y = -Math.PI / 2;
  g.add(sd2);
  addWheels(g, [-1.12, 1.12], [3.6, -3.3, -4.3], .48);
  places.hlm = places.hlm ||
    new THREE.MeshStandardMaterial({ color: 0xfff6dd, emissive: 0xfff1c8, emissiveIntensity: .3 });
  places.tlm = places.tlm ||
    new THREE.MeshStandardMaterial({ color: 0x8a1010, emissive: 0xff2020, emissiveIntensity: .3 });
  addLights(g, L, .8, .9);
  scene.add(g);
  return g;
}

// İstanbul minibüsü (Mercedes Sprinter modeli): turkuaz gövde, tavanda güzergah tabelası, yan camda durak şeridi.
const minibusRoutes = [
  'KAĞITHANE - MECİDİYEKÖY',
  'ÇAĞLAYAN - ŞİŞLİ',
  'GÜLTEPE - BEŞİKTAŞ',
  'SEYRANTEPE - MECİDİYEKÖY',
  'HAMİDİYE - ŞİŞLİ',
];

function createRealMinibus() {
  const real = buildRealVehicle('minibus', { color: '#16a3a0', lights: carLightMaterials() });
  if (!real) return null;
  const g = new THREE.Group();
  g.add(real);
  const L = real.userData.L,
    top = real.userData.top,
    route = minibusRoutes[Math.floor(Math.random() * minibusRoutes.length)];
  const [t] = signTexture(route, '#1b1b1b');
  const sg = new THREE.Mesh(new THREE.PlaneGeometry(1.9, .3), new THREE.MeshBasicMaterial({ map: t, color: 0xffffff }));
  sg.position.set(0, top + .17, L / 2 - 1.35);
  g.add(sg);
  const sg2 = sg.clone();
  sg2.rotation.y = Math.PI;
  sg2.position.z = L / 2 - 1.37;
  g.add(sg2);
  const box = new THREE.Mesh(new THREE.BoxGeometry(1.95, .34, .03), materials.dark);
  box.position.set(0, top + .17, L / 2 - 1.36);
  g.add(box);
  scene.add(g);
  g.userData.L = L;
  return g;
}

export function createDolmusMesh() {
  const real = createRealMinibus();
  if (real) return real;
  const g = new THREE.Group();
  const L = 5.8, W = 2;
  const body = new THREE.MeshStandardMaterial({ color: linearColor('#f0c419'), roughness: .4, metalness: .35 });
  addBox(g, W, 1.7, L, body, 0, 1.25, 0);
  addBox(g, W + .02, .6, L - 1.2, materials.glass, 0, 1.75, -.3);
  addBox(g, W - .15, .6, .06, materials.glass, 0, 1.75, L / 2 + .01);
  const [t, a] = signTexture('DOLMUŞ', '#1b1b1b');
  const sg = new THREE.Mesh(
    new THREE.PlaneGeometry(1.3, .38),
    new THREE.MeshBasicMaterial({ map: t, color: 0xffe680 })
  );
  sg.position.set(0, 2.32, L / 2 - .6);
  g.add(sg);
  const sg2 = sg.clone();
  sg2.rotation.y = Math.PI;
  sg2.position.z = L / 2 - .62;
  g.add(sg2);
  addWheels(g, [-.92, .92], [1.9, -1.9]);
  addLights(g, L, .85, .7);
  scene.add(g);
  return g;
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
  if (type === 'taxi') return createCarMesh({ taxi: true, col: '#f2c200' });
  if (type === 'panelvan') return createCarMesh({ van: true, col: o.col });
  if (type === 'moto') return createMotoMesh(o);
  if (type === 'bisiklet') return createBikeMesh(o);
  if (type === 'dolmus') return createDolmusMesh();
  if (type === 'police') return createPoliceMesh();
  return createCarMesh(o);
}

export const vehicleNames = {
  sedan: ['Tofaş Şahin', 'Tofaş Doğan', 'Renault Toros', 'Fiat Tempra', 'Opel Astra', 'Eski Sedan'],
  taxi: ['Taksi'],
  panelvan: ['Ford Transit', 'Fiat Doblo', 'Panelvan'],
  moto: ['Motosiklet 125cc', 'Kurye Motoru', 'Scooter'],
};
