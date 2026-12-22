// İnsan ve araba 3B modellerini kutulardan oluşturur, yürüme animasyonu.
import * as THREE from 'three';
import { linearColor, randomPick } from '../core/utils.js';
import { scene } from '../core/renderer.js';
import { places, signTexture } from './cityBuild.js';
import { carModelsReady, buildCarModel } from './vehicleAssets.js';
import { hasRealVehicle, buildRealVehicle } from './realVehicles.js';
import { createPersonModel, driveRigWalk } from './peopleAssets.js';

// ---------------- characters & vehicles ----------------
export const skinTones = ['#e2b896', '#c99a74', '#d8a57e', '#b98563', '#eac4a0', '#a87657'];
export const personMaterials = {}, personGeometries = {};
export const personMaterial = c =>
  personMaterials[c] ||
    (personMaterials[c] = new THREE.MeshStandardMaterial({ color: linearColor(c), roughness: .82 }));
export const boxGeometry = (w, h, d) => {
  const k = w + '_' + h + '_' + d;
  return personGeometries[k] || (personGeometries[k] = new THREE.BoxGeometry(w, h, d));
};
export const sphereGeometry = (r, ws, hs, a, b) => {
  const k = 's' + r + '_' + ws + '_' + (a || 0) + '_' + (b || 0);
  return personGeometries[k] ||
    (
      personGeometries[k] = a != null
        ? new THREE.SphereGeometry(r, ws, hs, 0, 6.29, a, b)
        : new THREE.SphereGeometry(r, ws, hs)
    );
};

// o.model: true ise önce hazır 3B modeli (peopleAssets.js) dener; yüklenmemişse kutu insan çizilir.
export function createPerson(o) {
  o = o || {};
  if (o.model) {
    const pm = createPersonModel(o);
    if (pm) {
      scene.add(pm);
      return pm;
    }
  }
  const g = new THREE.Group();
  const M = (geo, mat, x, y, z, par, sh) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    (par || g).add(m);
    if (sh) m.castShadow = true;
    return m;
  };
  const shirtC = o.shirt ||
    randomPick([
      '#7a3b2e', '#2e4a7a', '#3c3c3c', '#6b6b3a', '#8a8a8a', '#5a2d5a', '#c9c2b0', '#2f5f4f', '#9b4f2a', '#2b3a4a',
    ]);
  const shirt = personMaterial(shirtC),
    pants = personMaterial(o.pants || randomPick(['#2a2a2a', '#3a3f55', '#4a3c2c', '#555555', '#2b3a52'])),
    skinC = o.skin || randomPick(skinTones),
    skin = personMaterial(skinC),
    shoe = personMaterial(o.shoe || '#1d1b19'),
    sleeve = o.jacket ? personMaterial(o.jacket) : shirt;
  const dark = personMaterial('#1a1412');
  const hairC = o.hairc || randomPick(['#1d1611', '#3b2a1d', '#6b6b6b', '#2a1c12', '#4a3520']);
  const hairM = personMaterial(hairC);
  // gövde
  const hips = M(boxGeometry(.5, .22, .3), pants, 0, .92, 0, null, true);
  const torso = M(boxGeometry(.56, .6, .3), shirt, 0, 1.3, 0, null, true);
  M(boxGeometry(.6, .14, .32), o.jacket ? sleeve : shirt, 0, 1.56, 0);
  if (o.jacket) {
    M(boxGeometry(.6, .62, .33), sleeve, 0, 1.3, -.005);
    M(boxGeometry(.16, .5, .01), shirt, 0, 1.33, .168);
  }
  if (o.apron) M(boxGeometry(.48, .68, .02), personMaterial(o.apron), 0, 1.07, .17);
  if (o.skirt) {
    const sk = new THREE.Mesh(
      personGeometries.sk || (personGeometries.sk = new THREE.ConeGeometry(.42, .75, 12, 1, true)),
      personMaterial(o.skirt)
    );
    sk.material.side = THREE.DoubleSide;
    sk.position.y = .62;
    g.add(sk);
  }
  M(personGeometries.nk || (personGeometries.nk = new THREE.CylinderGeometry(.065, .075, .12, 8)), skin, 0, 1.67, 0);
  // baş ve yüz
  const head = new THREE.Group();
  head.position.y = 1.85;
  g.add(head);
  const hm = M(sphereGeometry(.155, 16, 12), skin, 0, 0, 0, head, true);
  hm.scale.set(1, 1.12, 1.03);
  for (const s of [-1, 1]) {
    M(sphereGeometry(.022, 8, 6), dark, s * .055, .02, .142, head);
    M(boxGeometry(.06, .013, .012), hairM, s * .058, .064, .14, head);
    M(sphereGeometry(.03, 6, 5), skin, s * .155, 0, 0, head);
  }
  M(boxGeometry(.034, .05, .04), skin, 0, -.02, .158, head);
  M(boxGeometry(.06, .012, .01), personMaterial('#7a4038'), 0, -.075, .148, head);
  if (o.mustache) M(boxGeometry(.11, .025, .025), hairM, 0, -.052, .155, head);
  if (o.beard) {
    const b = M(boxGeometry(.24, .12, .08), hairM, 0, -.11, .1, head);
    M(boxGeometry(.27, .16, .14), hairM, 0, -.05, .03, head).scale.set(1, 1, 1);
  }
  let hair = null;
  const hs = o.hs || (o.scarf ? 'scarf' : randomPick(['short', 'short', 'short', 'curly', 'long']));
  if (o.scarf) {
    M(sphereGeometry(.19, 14, 10, 0, 2.1), personMaterial(o.scarf), 0, .03, 0, head);
    M(boxGeometry(.36, .3, .12), personMaterial(o.scarf), 0, -.2, -.1, head);
  } else if (hs === 'short' || hs === 'long' || hs === 'curly') {
    hair = M(sphereGeometry(.168, 14, 10, 0, 1.35), hairM, 0, .04, -.005, head);
    if (hs === 'long') {
      M(boxGeometry(.3, .36, .1), hairM, 0, -.13, -.1, head);
    }
    if (hs === 'curly') {
      for (let i = 0; i < 7; i++) {
        const a = i / 7 * Math.PI * 2;
        M(
          sphereGeometry(.06, 6, 5),
          hairM,
          Math.sin(a) * .12,
          .1 + Math.cos(a * 2) * .02,
          Math.cos(a) * .1 - .02,
          head
        );
      }
    }
  }
  if (o.cap) {
    const c = M(
      personGeometries.cp || (personGeometries.cp = new THREE.CylinderGeometry(.17, .17, .08, 14)),
      personMaterial(o.cap),
      0,
      .15,
      0,
      head
    );
    if (o.capType !== 'bere') M(boxGeometry(.2, .02, .12), personMaterial(o.cap), 0, .12, .16, head);
  }
  // kollar ve bacaklar (iki parçalı)
  const arm = s => {
    const sh = new THREE.Group();
    sh.position.set(s * .34, 1.58, 0);
    g.add(sh);
    M(boxGeometry(.13, .32, .13), sleeve, 0, -.16, 0, sh, true);
    const el = new THREE.Group();
    el.position.y = -.32;
    sh.add(el);
    M(boxGeometry(.115, .28, .115), o.jacket || o.long ? sleeve : skin, 0, -.14, 0, el);
    M(boxGeometry(.1, .11, .08), skin, 0, -.33, 0, el);
    return [sh, el];
  };
  const leg = s => {
    const hp = new THREE.Group();
    hp.position.set(s * .13, .86, 0);
    g.add(hp);
    M(boxGeometry(.18, .42, .19), pants, 0, -.21, 0, hp, true);
    const kn = new THREE.Group();
    kn.position.y = -.42;
    hp.add(kn);
    M(boxGeometry(.16, .38, .17), pants, 0, -.19, 0, kn);
    M(boxGeometry(.17, .08, .28), shoe, 0, -.4, .05, kn);
    return [hp, kn];
  };
  const [aL, eL] = arm(-1), [aR, eR] = arm(1), [lL, kL] = leg(-1), [lR, kR] = leg(1);
  g.userData = { legL: lL, legR: lR, armL: aL, armR: aR, kneeL: kL, kneeR: kR, elbL: eL, elbR: eR, head, hair, torso };
  const s = o.scale || 1;
  g.scale.set(s, s, s);
  scene.add(g);
  return g;
}

export function animateWalk(g, t, a) {
  const u = g.userData;
  if (u.rig) {
    driveRigWalk(g, t, a);
    return;
  }
  const v = Math.sin(t) * a;
  u.legL.rotation.x = v;
  u.legR.rotation.x = -v;
  u.armL.rotation.x = -v * .8;
  u.armR.rotation.x = v * .8;
  if (u.kneeL) {
    u.kneeL.rotation.x = Math.max(0, Math.sin(t - 1.4)) * a * 1.5;
    u.kneeR.rotation.x = Math.max(0, Math.sin(t + Math.PI - 1.4)) * a * 1.5;
    u.elbL.rotation.x = -(.15 + Math.max(0, Math.sin(t)) * a * .6);
    u.elbR.rotation.x = -(.15 + Math.max(0, -Math.sin(t)) * a * .6);
  }
}

export const carColors = [
  '#f1efe8', '#b32b25', '#d9c9a3', '#3a5a8a', '#2f2f2f', '#7d8d6a', '#9a9a9a', '#e8e1cf', '#5a3a2a', '#1f4e79',
  '#c8c8c8',
];
// Araba: önce Kenney modelini dener (vehicleAssets.js), yüklenmemişse aşağıdaki kutu arabayı çizer.
// o.col: renk, o.taxi / o.van / o.police: araç türü
export const carLightMaterials = () => {
  places.hlm = places.hlm ||
    new THREE.MeshStandardMaterial({ color: 0xfff6dd, emissive: 0xfff1c8, emissiveIntensity: .3 });
  places.tlm = places.tlm ||
    new THREE.MeshStandardMaterial({ color: 0x8a1010, emissive: 0xff2020, emissiveIntensity: .3 });
  return [places.hlm, places.tlm];
};

function colorHash(c) {
  let h = 0;
  for (const ch of String(c)) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return h;
}

// Gerçek modeller (realVehicles.js): sedan → Tofaş ya da Golf, taksi → sarı Doblo (İstanbul taksisi), panelvan → Doblo. Polis Kenney'de kaldı.
function createRealCar(o, col) {
  if (o.police) return null;
  const nm = o.name || '';
  const name = (o.van || o.taxi)
    ? 'doblo'
    : /golf/i.test(nm)
      ? 'golf'
    : /tofa|şahin|doğan|kartal/i.test(nm)
      ? 'sahin'
    : (colorHash(col) % 2 ? 'golf' : 'sahin');
  const g = buildRealVehicle(name, { color: o.taxi ? '#f2c200' : col, lights: carLightMaterials() });
  if (!g) return null;
  if (o.taxi) {
    const [t] = signTexture('TAKSİ', '#111');
    const sign = new THREE.Mesh(
      new THREE.BoxGeometry(.75, .24, .3),
      [0, 0, new THREE.MeshStandardMaterial({ color: 0x111111 }), 0, 0, 0].map(m =>
        m || new THREE.MeshStandardMaterial({ map: t, color: 0xffe680, emissive: 0x332200 }))
    );
    sign.position.set(0, g.userData.top - .08, name === 'doblo' ? .5 : -.2);
    g.add(sign);
  }
  scene.add(g);
  return g;
}

function createModelCar(o) {
  const L = o.van ? 5.2 : 4.3;
  const col = o.col || randomPick(carColors);
  const real = createRealCar(o, col);
  if (real) return real;
  const name = o.police
    ? 'police'
    : o.taxi
      ? 'taxi'
    : o.van
      ? 'van'
    : (colorHash(col) % 3 === 0 ? 'hatchback' : 'sedan');
  const g = buildCarModel(name, { length: L, color: col });
  if (!g) return null;
  // Gece yanan farlar ve stop lambaları (malzemeleri time.js gece parlatır)
  const [hl, tl] = carLightMaterials();
  const y = g.userData.top * .42;
  for (const x of [-.55, .55]) {
    const h = new THREE.Mesh(new THREE.BoxGeometry(.34, .13, .04), hl);
    h.position.set(x, y, L / 2 + .02);
    g.add(h);
    const r = new THREE.Mesh(new THREE.BoxGeometry(.34, .12, .04), tl);
    r.position.set(x, y, -L / 2 - .02);
    g.add(r);
  }
  scene.add(g);
  g.userData.L = L;
  return g;
}

export function createCarMesh(o) {
  o = o || {};
  if (carModelsReady() || hasRealVehicle('sahin')) {
    const m = createModelCar(o);
    if (m) return m;
  }
  const g = new THREE.Group();
  const col = linearColor(o.col || randomPick(carColors));
  const body = new THREE.MeshStandardMaterial({ color: col, roughness: .35, metalness: .55 });
  const glassM = new THREE.MeshStandardMaterial({ color: 0x1d2630, roughness: .08, metalness: .6 });
  const L = o.van ? 5.2 : 4.3, Wd = 1.8;
  const b = new THREE.Mesh(new THREE.BoxGeometry(Wd, o.van ? 1.7 : .62, L), body);
  b.position.y = o.van ? 1.25 : .72;
  g.add(b);
  if (!o.van) {
    const cab = new THREE.Mesh(new THREE.BoxGeometry(Wd - .12, .52, L * .52), glassM);
    cab.position.set(0, 1.28, -.12);
    g.add(cab);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(Wd - .14, .07, L * .46), body);
    roof.position.set(0, 1.56, -.12);
    g.add(roof);
    const hood = new THREE.Mesh(new THREE.BoxGeometry(Wd - .02, .08, L * .3), body);
    hood.position.set(0, 1.05, L * .34);
    hood.rotation.x = -.08;
    g.add(hood);
  } else {
    const w = new THREE.Mesh(new THREE.BoxGeometry(Wd + .01, .5, L * .25), glassM);
    w.position.set(0, 1.6, L * .36);
    g.add(w);
  }
  if (o.taxi) {
    const t = new THREE.Mesh(new THREE.BoxGeometry(.7, .2, .3), new THREE.MeshBasicMaterial({ color: 0xffd200 }));
    t.position.set(0, 1.7, -.1);
    g.add(t);
  }
  const bump = new THREE.MeshStandardMaterial({ color: 0x222222, roughness: .6 });
  for (const z of [L / 2, -L / 2]) {
    const bb = new THREE.Mesh(new THREE.BoxGeometry(Wd + .04, .2, .12), bump);
    bb.position.set(0, .5, z);
    g.add(bb);
  }
  const wg = places.wg || (places.wg = new THREE.CylinderGeometry(.34, .34, .24, 14)),
    wm = places.wm || (places.wm = new THREE.MeshStandardMaterial({ color: 0x151515, roughness: .8 })),
    rim = places.rim ||
      (places.rim = new THREE.MeshStandardMaterial({ color: 0xbfc3c7, metalness: .8, roughness: .3 })),
    rg = places.rg || (places.rg = new THREE.CylinderGeometry(.2, .2, .25, 10));
  for (const [x, z] of [[-.86, L / 2 - .78], [.86, L / 2 - .78], [-.86, -L / 2 + .78], [.86, -L / 2 + .78]]) {
    const w = new THREE.Mesh(wg, wm);
    w.rotation.z = Math.PI / 2;
    w.position.set(x, .34, z);
    g.add(w);
    const r = new THREE.Mesh(rg, rim);
    r.rotation.z = Math.PI / 2;
    r.position.set(x * 1.01, .34, z);
    g.add(r);
  }
  const hl = places.hlm ||
    (places.hlm = new THREE.MeshStandardMaterial({ color: 0xfff6dd, emissive: 0xfff1c8, emissiveIntensity: .3 })),
    tl = places.tlm ||
      (places.tlm = new THREE.MeshStandardMaterial({ color: 0x8a1010, emissive: 0xff2020, emissiveIntensity: .3 }));
  for (const x of [-.6, .6]) {
    const h = new THREE.Mesh(new THREE.BoxGeometry(.36, .14, .04), hl);
    h.position.set(x, .86, L / 2 + .01);
    g.add(h);
    const r = new THREE.Mesh(new THREE.BoxGeometry(.36, .12, .04), tl);
    r.position.set(x, .86, -L / 2 - .01);
    g.add(r);
  }
  g.traverse(m => {
    if (m.isMesh) m.castShadow = true;
  });
  scene.add(g);
  g.userData.L = L;
  return g;
}
