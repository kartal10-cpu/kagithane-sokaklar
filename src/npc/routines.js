// Yayaların günlük rutinleri: nereye gider, nerede oturur.
import * as THREE from 'three';
import { linearColor, randomPick, random, seededRange } from '../core/utils.js';
import { roadEdges, sidewalkWidth, districtAt } from '../world/layout.js';
import { benches } from '../world/cityBuild.js';
import { createPerson } from '../world/models.js';
import { setRigMode, attachToRightHand, attachToBack } from '../world/peopleAssets.js';
import { player, pedestrians } from '../core/state.js';
import { pedestrianLines, edgePosition, randomEdgeNear } from './population.js';
import { quality } from '../systems/settings.js';
import { randomRange } from '../core/periodic.js';
import { weather } from '../world/weather.js';
import { dayOfWeek, hourOfDay } from '../systems/calendar.js';
import { isBayram } from '../game.js';

// ---------- yaya rutinleri ----------
export const districtCrowdFactor = (d, h) => {
  const night = h < 6 || h >= 22;
  return {
    carsi: 1.3,
    plaza: 1.35,
    kuyulu: 1,
    ihlamur: 1,
    dere: 1,
    sanayi: night ? .12 : h >= 8 && h < 19 ? .9 : .35,
    site: night ? .4 : .85,
    bahce: .6,
    park: night ? .15 : 1.1,
  }[d] ||
    1;
};

export function targetPedestrianCount() {
  const h = hourOfDay();
  const base = h < 5
    ? 4
    : h < 7
      ? 10
    : h < 9.5
      ? 30
    : h < 12
      ? 24
    : h < 14
      ? 30
    : h < 17
      ? 26
    : h < 21
      ? 36
    : h < 23
      ? 18
    : 9;
  return base * districtCrowdFactor(districtAt(player.x, player.z), h) * (isBayram() ? 1.25 : 1) * (weather.popK || 1);
}

export function pickPedestrianEdge() {
  const h = hourOfDay();
  for (let k = 0; k < 6; k++) {
    const e = randomEdgeNear(player.x, player.z, 20, 170);
    if (!e) continue;
    const f = districtCrowdFactor(districtAt((e.A.x + e.B.x) / 2, (e.A.z + e.B.z) / 2), h);
    if (random() < f / 1.35) return e;
  }
  return null;
}

export const pedestrianLinesByType = {
  kid: [
    ["Abi top oynayalım mı? Sen kalede dur!"],
    ["Okul bitti, yaşasın!"],
    ["Abi kedimi gördün mü? Sarı, kuyruğu kalın."],
  ],
  worker: [
    ["Usta beni bekliyor, kaçtım."],
    ["Sanayide iş çok, para az."],
    ["Akşama kadar yağa bulandık, eve gidince yıkanacağım."],
  ],
  shop: [
    ["Pazardan geliyorum, domates yine pahalı."],
    ["Market indirim yapmış, koştum."],
    ["Kızıma ayakkabı alacağım, Çeliktepe'de bir yer varmış."],
  ],
  office: [["Toplantıya geç kalıyorum!"], ["Yeşilce'de kira iki katına çıktı, inanılır gibi değil."]],
  young: [
    ["Akşam halı saha var, gelirsin di mi?"],
    ["Kanka bu şehirde her şey pahalı."],
    ["Konsere gidiyoruz, meydanda."],
  ],
  bayram: [
    ["Bayramın mübarek olsun evladım!"],
    ["İyi bayramlar! Şekerimiz bitti, eve dönüyoruz."],
    ["Bayram bayram olsun, küslük olmasın."],
  ],
  kidB: [["İyi bayramlar abi! Şeker var mı?"], ["Bayramınız kutlu olsun! Harçlık topluyoruz."]],
};

export function spawnPedestrian() {
  if (pedestrians.length >= targetPedestrianCount() * quality.pop) return;
  const e = pickPedestrianEdge();
  if (!e) return;
  const h = hourOfDay(),
    d = districtAt((e.A.x + e.B.x) / 2, (e.A.z + e.B.z) / 2),
    wk = dayOfWeek() < 5,
    bay = isBayram();
  const r = random();
  let kind = 'norm';
  if (((h >= 7 && h < 8.7) || (h >= 14.7 && h < 16.6)) && wk && r < .35) {
    kind = 'kid';
  } else if (bay && r < .3) {
    kind = 'kidB';
  } else if (d === 'sanayi' && h >= 7 && h < 19 && r < .6) {
    kind = 'worker';
  } else if ((d === 'carsi' || d === 'plaza') && h >= 9 && h < 20 && r < .4) {
    kind = 'shop';
  } else if (d === 'site' && h >= 8 && h < 19 && r < .45) {
    kind = 'office';
  } else if (h >= 18 && r < .3) {
    kind = 'young';
  }
  const o = random();
  let look = {}, name = randomPick(['Komşu', 'Abi', 'Abla', 'Delikanlı']), lines = randomPick(pedestrianLines);
  if (kind === 'kid' || kind === 'kidB') {
    look = {
      scale: .72,
      shirt: kind === 'kid' ? '#2b3a6a' : randomPick(['#c0392b', '#2c6fbb', '#e0a02a', '#7a3fa0']),
      pants: '#2a2a3a',
    };
    name = 'Çocuk';
    lines = randomPick(kind === 'kid' ? pedestrianLinesByType.kid : pedestrianLinesByType.kidB);
  } else if (kind === 'worker') {
    look = { shirt: '#2f4f7a', pants: '#2f4f7a', cap: randomPick(['#2f4f7a', '#555', null]) || undefined };
    name = 'İşçi';
    lines = randomPick(pedestrianLinesByType.worker);
  } else if (kind === 'office') {
    look = { shirt: '#f2f2f0', jacket: randomPick(['#2a2a2a', '#2b3a52', '#4a4a4a']), pants: '#2a2a2a' };
    name = randomPick(['Plazacı', 'Memur', 'Abla']);
    lines = randomPick(pedestrianLinesByType.office);
  } else if (kind === 'young') {
    look = { shirt: randomPick(['#c0392b', '#1f1f1f', '#3d7a5a', '#7a3fa0', '#e0a02a']) };
    name = randomPick(['Delikanlı', 'Genç', 'Kız']);
    lines = randomPick(pedestrianLinesByType.young);
  } else if (o < .13) {
    look = { scarf: randomPick(['#8a3a4a', '#4a5a8a', '#6a6a3a', '#2f2f2f', '#7a5a3a']) };
    name = 'Teyze';
  } else if (o < .25) {
    look = { hairc: randomPick(['#bbbbbb', '#5a3a2a', '#8a6a4a']) };
    name = 'Teyze';
  } else if (o < .36) {
    look = { hairc: '#cccccc', cap: '#333', mustache: true, jacket: randomPick(['#4a3f33', '#3a3a3a']) };
    name = 'Amca';
  }
  if (kind === 'shop') {
    name = randomPick(['Abla', 'Teyze', 'Abi']);
    lines = randomPick(pedestrianLinesByType.shop);
  }
  if (bay && kind !== 'kidB' && random() < .5) lines = randomPick(pedestrianLinesByType.bayram);
  // Hazır 3B model seçimi için ipuçları: cinsiyet (isimden) ve yaya türü.
  look.model = true;
  look.gender = ['Abla', 'Teyze', 'Kız'].includes(name)
    ? 'f'
    : ['Abi', 'Amca', 'Delikanlı'].includes(name)
      ? 'm'
    : undefined;
  look.kid = kind === 'kid' || kind === 'kidB';
  look.worker = kind === 'worker';
  look.young = kind === 'young' || name === 'Delikanlı';
  look.old = name === 'Teyze';
  if (look.old && !look.scarf && !look.hairc) look.hairc = '#bbbbbb';
  const m = createPerson(look);
  const u = m.userData;
  if (kind === 'kid' || kind === 'kidB') {
    const bp = new THREE.Mesh(new THREE.BoxGeometry(.42, .48, .18), new THREE.MeshStandardMaterial({
        color: linearColor(randomPick(['#c0392b', '#2c6fbb', '#e0a02a', '#2f8a4c'])),
        roughness: .8,
      }));
    if (u.rig) bp.scale.setScalar(.68);
    if (!(u.rig && attachToBack(m, bp))) {
      bp.position.set(0, 1.3, -.27);
      m.add(bp);
    }
  }
  if (kind === 'shop' || (kind === 'norm' && random() < .15)) {
    const bag = new THREE.Mesh(new THREE.BoxGeometry(.28, .32, .14), new THREE.MeshStandardMaterial({
        color: linearColor(randomPick(['#f4f1ea', '#e8d8b0', '#c0392b', '#2c6fbb'])),
        roughness: .9,
      }));
    if (!(u.rig && attachToRightHand(m, bag, -.2))) {
      bag.position.set(0, -.8, 0);
      u.armR.add(bag);
    }
  }
  pedestrians.push({
    m,
    e,
    s: random() * e.len,
    dir: random() < .5 ? 1 : -1,
    side: random() < .5 ? 1 : -1,
    v: seededRange(1.1, 1.6) * (kind === 'kid' ? 1.2 : 1),
    t: random() * 9,
    lines,
    name,
    pause: 0,
    kind,
  });
}

// bankta oturanlar ve sohbet grupları
export function applySittingPose(m) {
  const u = m.userData;
  if (u.rig) {
    setRigMode(m, 'sit');
    return;
  }
  u.legL.rotation.x = u.legR.rotation.x = -1.5;
  if (u.kneeL) u.kneeL.rotation.x = u.kneeR.rotation.x = 1.5;
  u.armL.rotation.x = u.armR.rotation.x = -.4;
}

export function seatedPeopleTick() {
  const h = hourOfDay();
  if (h < 8 || h > 21.5 || weather.rain > .4) return;
  let sit = pedestrians.filter(a => a.sit).length;
  if (sit < 5) {
    const cand = benches.filter(b => {
      const d = Math.hypot(b[0] - player.x, b[1] - player.z);
      return d > 18 &&
        d < 90 &&
        !pedestrians.some(a => a.sit && Math.hypot(a.m.position.x - b[0], a.m.position.z - b[1]) < 1.5);
    });
    if (cand.length) {
      const b = randomPick(cand);
      const who = random();
      const m = createPerson(
        who < .5
          ? { hairc: '#cccccc', cap: '#333', mustache: true, model: true }
          : who < .75
            ? { scarf: randomPick(['#8a3a4a', '#4a5a8a', '#6a6a3a']), old: true, model: true }
          : { hairc: randomPick(['#bbbbbb', '#5a3a2a']), gender: 'f', model: true }
      );
      applySittingPose(m);
      const bf = b[3] !== undefined ? Math.atan2(b[3] - b[0], b[4] - b[1]) : b[2];
      m.position.set(b[0] - Math.sin(bf) * .02, m.userData.rig ? .07 : .05, b[1] - Math.cos(bf) * .02);
      m.rotation.y = bf;
      pedestrians.push({
        m,
        e: roadEdges[0],
        s: 0,
        dir: 1,
        side: 1,
        v: 0,
        t: 0,
        lines: randomPick([
          ["Otur evladım, şu güzel havaya bak."],
          ["Gençliğimde bu park tarlaydı, inanır mısın?"],
          ["Torunumu bekliyorum, okuldan çıkacak."],
        ]),
        name: who < .5 ? 'Amca' : 'Teyze',
        pause: 1e9,
        stay: true,
        sit: true,
      });
    }
  }
  const grp = pedestrians.filter(a => a.grp).length;
  if (
    grp < 6 &&
    h >= 16 &&
    ['kuyulu', 'ihlamur', 'dere', 'carsi'].includes(districtAt(player.x, player.z)) &&
    random() < .4
  ) {
    const e = randomEdgeNear(player.x, player.z, 30, 100, e => !e.r.main);
    if (e) {
      const s = randomRange(10, e.len - 10), side = random() < .5 ? 1 : -1;
      const c = edgePosition(e, s, 1, side * (e.r.w / 2 + sidewalkWidth * .5));
      const n = 2 + Math.floor(random() * 2);
      const gid = random();
      for (let i = 0; i < n; i++) {
        const a = i / n * Math.PI * 2;
        const m = createPerson(
          random() < .25 ? { scarf: randomPick(['#8a3a4a', '#4a5a8a']), model: true } : { model: true }
        );
        setRigMode(m, 'talk');
        m.position.set(c.x + Math.sin(a) * .75, .16, c.z + Math.cos(a) * .75);
        m.rotation.y = a + Math.PI;
        pedestrians.push({
          m,
          e,
          s,
          dir: 1,
          side,
          v: 0,
          t: random() * 6,
          lines: randomPick([
            ["Biz de konuşuyorduk, Yusuf'un bıyığının yarısı bulunmuş diyorlar."],
            ["Akşam yemeğine gelin bize, dolma yaptım."],
            ["Bu mahallede herkes birbirini tanır evladım."],
          ]),
          name: randomPick(['Komşu', 'Teyze', 'Abi']),
          pause: 1e9,
          stay: true,
          grp: gid,
        });
      }
    }
  }
}
