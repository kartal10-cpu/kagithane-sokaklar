// Dükkân ve ev içleri: odaya girme/çıkma, dükkân sahibiyle konuşma, alışveriş.
import * as THREE from 'three';
import { linearColor, angleDiff, randomPick } from '../core/utils.js';
import { camera, scene } from '../core/renderer.js';
import { sidewalkWidth } from './layout.js';
import { buildingLots, places, lotFront, signTexture } from './cityBuild.js';
import { carColors, createCarMesh, createPerson, animateWalk } from './models.js';
import { setRigMode } from './peopleAssets.js';
import { player, storyState, cameraYaw, clockMinutes, money, setCameraYaw, setClockMinutes } from '../core/state.js';
import { addItem, addMoney, dialogue, fadeThen, say, toast } from '../ui/dialogue.js';
import { currentStep, updateObjective } from '../story/story.js';
import { currentJob, offerJob, setCurrentJob, updateSideJobText } from '../systems/jobs.js';
import {
  needs,
  ownedVehicles,
  applyTime,
  barberMenu,
  extraKeeperChoices,
  dealerMenu,
  homeFurniture,
  homeInteract,
  homePrompt,
  makeParkedCar,
  clearParkingSpot,
  miniGameKeeperChoices,
  saveGame,
  sellMenu,
  showPrompt,
  shopGate,
  standUp,
} from '../game.js';

// ---------------- interiors ----------------
export const interiorScene = new THREE.Scene();
interiorScene.background = new THREE.Color(0x15110d);
interiorScene.add(new THREE.HemisphereLight(0xfff3e0, 0x5a4a3a, 0.9));
export const interiorLight = new THREE.PointLight(0xfff0d6, 1.4, 40, 1);
interiorLight.position.set(0, 3.2, 0);
interiorScene.add(interiorLight);
export let currentRoom = null;
export const roomSizes = {
  market: [14, 10, '#ece9e2', '#d8dcdd'],
  berber: [8, 6, '#f2ede4', '#bfa98e'],
  kahve: [11, 9, '#d9c7a8', '#8a6a4a'],
  kafe: [12, 9, '#e8dccb', '#8a6a4a'],
  eczane: [8, 7, '#f6f7f6', '#dbe7dd'],
  firin: [8, 6, '#efe2c8', '#c49a62'],
  tamir: [14, 10, '#b9b6ae', '#6d6a65'],
  galeri: [16, 12, '#f0f0f0', '#bdbdbd'],
  dukkan: [8, 6, '#ece6da', '#c8bba4'],
  saglik: [10, 8, '#f2f5f4', '#d0dad6'],
  ofis: [12, 9, '#e9ecee', '#7a6a5a'],
  depo: [16, 12, '#8e8a82', '#5c5953'],
  home: [11, 9, '#efe4cf', '#9a6a44'],
};
export const shopKeepers = {
  market: ['Kasiyer', 'Hoş geldin abi, buyur.'],
  berber: ['Kalfa', 'Buyur abi, otur. Usta dışarıda, ben bakarım.'],
  kahve: ['Ocakçı', 'Çay mı, kahve mi? Okey masası dolu, tavla boş.'],
  kafe: ['Garson', 'Hoş geldiniz! Ne alırsınız?'],
  eczane: ['Eczacı', 'İyi günler, buyurun.'],
  firin: ['Fırıncı', 'Ekmek yeni çıktı, sıcacık!'],
  tamir: ['Çırak', 'Usta dışarıda abi. Bir şey mi lazım?'],
  galeri: ['Galerici', 'Gel abi gel, bugün sana özel fiyat.'],
  dukkan: ['Dükkân sahibi', 'Buyur kardeşim.'],
  saglik: ['Hemşire', 'Geçmiş olsun, buyurun.'],
  ofis: ['Sekreter', 'Ferhat Bey toplantıda. Randevunuz var mı?'],
  depo: null,
  home: null,
};
export const shopItems = {
  market: [['Su', 10], ['Ekmek', 15], ['Çikolata', 30], ['Sigara böreği', 40]],
  kahve: [['Çay', 10], ['Türk kahvesi', 40]],
  kafe: [['Latte', 80], ['Tost', 90], ['Limonata', 60]],
  firin: [['Ekmek', 15], ['Poğaça', 25], ['Simit', 20]],
  eczane: [['Yara bandı', 30], ['Kolonya', 60]],
  dukkan: [['Hediyelik', 120]],
  tamir: [],
  berber: [],
  galeri: [],
  saglik: [],
  ofis: [],
};

export function buildRoom(Sh) {
  if (currentRoom) interiorScene.remove(currentRoom.g);
  const isHome = Sh === 'home';
  const T_ = isHome ? 'home' : Sh.int;
  const [w, d, wc, fc] = roomSizes[T_] || roomSizes.dukkan;
  const g = new THREE.Group();
  const h = 3.6;
  const M = c => new THREE.MeshStandardMaterial({ color: linearColor(c), roughness: .85 });
  const room = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d),
    new THREE.MeshStandardMaterial({ color: linearColor(wc), side: THREE.BackSide, roughness: .9 })
  );
  room.position.y = h / 2;
  g.add(room);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(w, d), M(fc));
  fl.rotation.x = -Math.PI / 2;
  fl.position.y = .01;
  g.add(fl);
  const obst = [];
  const add = (bw, bh, bd, c, x, y, z, solid) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), M(c));
    m.position.set(x, y, z);
    m.castShadow = true;
    g.add(m);
    if (solid !== false && y < 1.5) obst.push([x - bw / 2, x + bw / 2, z - bd / 2, z + bd / 2]);
    return m;
  };
  const name = isHome ? 'Lale Apartmanı · Ev' : Sh.name;
  if (!isHome && T_ !== 'depo') {
    const [t, asp] = signTexture(name, Sh.col);
    const sg = new THREE.Mesh(
      new THREE.PlaneGeometry(Math.min(w - 1, asp * 1.0), 1.0),
      new THREE.MeshBasicMaterial({ map: t })
    );
    sg.position.set(0, 2.9, -d / 2 + .02);
    g.add(sg);
  }
  add(1.6, 2.4, .05, '#3a2f26', 0, 1.2, d / 2 - .03, false);
  let keeper = null, kp = [w / 2 - 2, -d / 2 + 1.4];
  const extra = [];
  if (T_ === 'market') {
    for (let r = 0; r < 3; r++) {
      const x = -w / 2 + 2.5 + r * 3.2;
      add(1.1, 1.9, d * .5, '#d8d4cc', x, .95, .2);
      for (let k = 0; k < 10; k++) {
        for (let lv = 0; lv < 3; lv++) {
          add(
            .25,
            .3,
            .25,
            randomPick(['#c0392b', '#2c6fbb', '#e0a02a', '#2f8a4c', '#7a3fa0', '#e8e1cf']),
            x + (k % 2 ? .32 : -.32),
            .55 + lv * .55,
            .2 - d * .2 + k * (d * .4 / 9),
            false
          );
        }
      }
    }
    add(2.2, 1, .8, '#6b5a4a', w / 2 - 2, .5, d / 2 - 2.6);
    kp = [w / 2 - 2, d / 2 - 3.5];
    add(1.2, 2, .7, '#dfe8ec', -w / 2 + .8, 1, -d / 2 + 1.5);
  } else if (T_ === 'berber') {
    for (let i = 0; i < 3; i++) {
      const x = -w / 2 + 1.6 + i * 2.2;
      add(.7, 1, .7, '#2a211a', x, .5, -d / 2 + 1.6);
      add(1.2, 1.4, .05, '#bfd3dc', x, 1.9, -d / 2 + .05, false);
    }
    kp = [w / 2 - 1.4, -d / 2 + 2.2];
  } else if (T_ === 'kahve' || T_ === 'kafe') {
    const n = T_ === 'kahve' ? 3 : 4;
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < 2; j++) {
        const x = -w / 2 + 2 + i * ((w - 4) / (n - 1)), z = -.4 + j * 2.6;
        add(.9, .75, .9, T_ === 'kahve' ? '#6e4a2c' : '#7a5232', x, .38, z);
        add(.4, .45, .4, '#3a2f25', x + .75, .22, z, false);
        add(.4, .45, .4, '#3a2f25', x - .75, .22, z, false);
        if (T_ === 'kahve') {
          add(.5, .04, .35, '#c9a46a', x, .77, z, false);
          extra.push([x + .75, z]);
        }
      }
    }
    add(w - 3, 1, .7, '#5a3e2a', 0, .5, -d / 2 + 1.5);
    kp = [0, -d / 2 + .8];
  } else if (T_ === 'eczane') {
    add(w - 2, 1, .7, '#f8f8f8', 0, .5, -d / 2 + 2);
    for (let i = 0; i < 5; i++) add(1.2, 2.4, .4, '#e3ece6', -w / 2 + 1 + i * 1.5, 1.2, -d / 2 + .25, false);
    kp = [0, -d / 2 + 1.2];
  } else if (T_ === 'firin') {
    add(w - 2, 1, .8, '#d8b98a', 0, .5, -d / 2 + 2);
    for (let i = 0; i < 4; i++) {
      for (let k = 0; k < 6; k++) add(.5, .18, .25, '#c98a3a', -w / 2 + 1.4 + k * .9, 1.3 + i * .4, -d / 2 + .4, false);
    }
    add(1.8, 2, 1, '#8a3a2a', w / 2 - 1.2, 1, -d / 2 + .7);
    kp = [0, -d / 2 + 1.3];
  } else if (T_ === 'tamir') {
    const c = createCarMesh({ col: randomPick(carColors) });
    scene.remove(c);
    g.add(c);
    c.position.set(-2, 1.2, 0);
    add(3, .15, 5, '#c0392b', -2, 1, 0, true);
    add(.2, 1.2, .2, '#555', -3.4, .6, -2.2);
    add(.2, 1.2, .2, '#555', -.6, .6, -2.2);
    for (let i = 0; i < 6; i++) add(.7, .7, .25, '#1a1a1a', w / 2 - 1, .35 + i * 0, -d / 2 + 1 + i * .9, false);
    add(2.5, 1, .8, '#7a6a5a', w / 2 - 2.5, .5, d / 2 - 2.5);
    kp = [w / 2 - 2.5, d / 2 - 3.4];
  } else if (T_ === 'galeri') {
    for (let i = 0; i < 3; i++) {
      const c = createCarMesh({ col: randomPick(carColors) });
      scene.remove(c);
      g.add(c);
      c.position.set(-w / 2 + 3 + i * 5, 0, 0);
      c.rotation.y = .5;
      obst.push([-w / 2 + 1.5 + i * 5, -w / 2 + 4.5 + i * 5, -2.5, 2.5]);
    }
    add(2, .8, 1, '#6b5a4a', w / 2 - 2, .4, -d / 2 + 2);
    kp = [w / 2 - 2, -d / 2 + 1.2];
  } else if (T_ === 'saglik') {
    add(2, .6, .9, '#ffffff', -w / 2 + 1.5, .5, -d / 2 + 2);
    add(2, .6, .9, '#ffffff', -w / 2 + 1.5, .5, 0);
    add(2.5, 1, .7, '#dfe6e4', w / 2 - 2, .5, -d / 2 + 2);
    kp = [w / 2 - 2, -d / 2 + 1.2];
  } else if (T_ === 'ofis') {
    add(3, .8, 1.4, '#3a2a1e', 0, .4, -d / 2 + 2.5);
    add(1, 1.2, 1, '#1b2631', 0, .6, -d / 2 + 1.3, false);
    add(.5, 1.6, .5, '#2f6f3a', w / 2 - 1, .8, -d / 2 + 1);
    kp = [0, -d / 2 + 1.3];
  } else if (T_ === 'depo') {
    for (let i = 0; i < 10; i++) {
      add(1.6, 1.6, 1.6, '#9a7b52', -w / 2 + 1.5 + (i % 5) * 2.2, .8 + (i > 4 ? 1.6 : 0), -d / 2 + 1.5, i < 5);
    }
    for (let i = 0; i < 6; i++) add(1.2, 1.2, 1.2, '#8a6b42', w / 2 - 2, .6, -2 + i * 1.5);
    add(2, .8, 1, '#4a3a2a', 0, .4, 0);
    const lamp = new THREE.PointLight(0xffd28a, 1.2, 12, 1);
    lamp.position.set(0, 2, 0);
    g.add(lamp);
    add(.4, .05, .3, '#e8e0c8', 0, .83, 0, false);
    places.desk = { x: 0, z: 0 };
    kp = null;
  } else if (T_ === 'giyim') {
    for (let r = 0; r < 3; r++) {
      const x = -w / 2 + 2.5 + r * 3;
      add(.06, 1.6, 3, '#999', x, .8, 0);
      add(2.4, .04, .04, '#999', x, 1.6, -1.4, false);
      add(2.4, .04, .04, '#999', x, 1.6, 1.4, false);
      for (let k = 0; k < 9; k++) {
        add(
          .5,
          .75,
          .1,
          randomPick(['#b32b25', '#1f3a6b', '#f2f0ea', '#1f1f1f', '#5a6a3a', '#c9a43a', '#8e44ad', '#2f4a72']),
          x + (k % 2 ? .25 : -.25),
          1.15,
          -1.3 + k * .32,
          false
        );
      }
    }
    add(1.2, 2.2, .06, '#cfd8dc', w / 2 - .1, 1.3, 1.5, false);
    add(2.2, 1, .7, '#6a5a4a', w / 2 - 2, .5, -d / 2 + 2);
    kp = [w / 2 - 2, -d / 2 + 1.2];
  } else if (T_ === 'mobilya') {
    add(2.6, .5, .9, '#6a4a7a', -w / 2 + 2, .25, -1);
    add(2.6, .6, .25, '#6a4a7a', -w / 2 + 2, .7, -1.4);
    add(1.6, .9, .08, '#111', -w / 2 + .2, 1.2, 2, false);
    add(2.2, .25, 2.3, '#4a6a9a', 2, .3, 2.5);
    add(.8, 1.9, .7, '#e8e8e8', w / 2 - .6, .95, -1);
    add(1.4, 2, .35, '#6a4a32', 0, 1, -d / 2 + .25);
    add(3, .02, 2, '#8a2a22', 0, .02, 0, false);
    add(2.2, 1, .7, '#6a5a4a', w / 2 - 2, .5, d / 2 - 2.5);
    kp = [w / 2 - 2, d / 2 - 3.4];
  } else if (T_ === 'home') {
    add(3, .8, 1, '#7a3b2e', -w / 2 + 2, .4, -d / 2 + 1);
    add(2.6, .05, 1.8, '#a0522d', -w / 2 + 2, .02, -d / 2 + 2.6, false);
    add(1.4, .9, .5, '#222', w / 2 - 1, 1, -d / 2 + .3);
    add(2, .7, 1, '#d9d0c0', 0, .35, 0);
    add(2, .5, 2.2, '#e8e0d0', w / 2 - 1.4, .25, d / 2 - 2.2);
    places.bed = { x: w / 2 - 1.4, z: d / 2 - 2.2 };
    kp = null;
    homeFurniture(add, w, d);
    {
      const st = currentStep(), scene_ = st && st.enter === 'home';
      /* hikâye evdeyse aile de evde */ if (storyState.ch <= 1 || scene_) {
        const a = createPerson({
          shirt: '#7a5a6a',
          scarf: '#a05a6a',
          pants: '#3a2f2f',
          template: 'kate',
          toon: 'nermin',
          model: true,
        });
        scene.remove(a);
        g.add(a);
        a.position.set(-2, 0, -.5);
        a.rotation.y = .6;
        if (!(scene_ && st.noElif)) {
          const e = createPerson({
            shirt: '#2c6fbb',
            pants: '#2a2a2a',
            hairc: '#3b2a1d',
            template: 'megan',
            toon: 'elif',
            model: true,
          });
          scene.remove(e);
          g.add(e);
          e.position.set(1, 0, -1);
          e.rotation.y = -.3;
        }
      }
    }
  } else {
    add(w - 2, 1, .7, '#cfc6b6', 0, .5, -d / 2 + 2);
    kp = [0, -d / 2 + 1.2];
  }
  if (kp) {
    keeper = createPerson({
      shirt: randomPick(['#f4f1ea', '#2a4d7a', '#3a3a3a', '#7a3b2e']),
      apron: T_ === 'firin' || T_ === 'kafe' || T_ === 'kahve'
        ? '#f4f1ea'
        : T_ === 'eczane' || T_ === 'saglik'
          ? '#ffffff'
        : undefined,
      model: true,
    });
    scene.remove(keeper);
    g.add(keeper);
    keeper.position.set(kp[0], 0, kp[1]);
    keeper.rotation.y = Math.atan2(-kp[0], d / 2 - kp[1]);
  }
  for (const [x, z] of extra) {
    const p = createPerson({
      hairc: '#bbbbbb',
      mustache: true,
      shirt: randomPick(['#5a4a3a', '#3a3a3a', '#4a4a5a']),
      model: true,
    });
    scene.remove(p);
    g.add(p);
    p.position.set(x, p.userData.rig ? -.25 : -.38, z);
    if (p.userData.rig) setRigMode(p, Math.random() < .5 ? 'sittalk' : 'sit');
    p.userData.legL.rotation.x = -1.4;
    p.userData.legR.rotation.x = -1.4;
    p.rotation.y = -Math.PI / 2;
  }
  interiorScene.add(g);
  currentRoom = { g, w, d, sh: Sh, keeper, obst, door: [0, d / 2 - .6], T: T_ };
  interiorLight.distance = Math.max(w, d) * 2;
}

export function enterShop(Sh) {
  if (player.car) return;
  if (!shopGate(Sh)) return;
  const st = currentStep();
  if (st && st.night && st.enter === Sh.id) {
    const h = (clockMinutes / 60) % 24;
    if (h > 6 && h < 21) {
      toast('Kapı kilitli', 'Gece gel ya da evde uyu');
      return;
    }
  }
  fadeThen(Sh === 'home' ? 'Ev' : Sh.name, () => {
    buildRoom(Sh);
    player.inside = Sh;
    scene.remove(player.m);
    interiorScene.add(player.m);
    player.ix = 0;
    player.iz = currentRoom.d / 2 - 1.5;
    player.h = Math.PI;
    setCameraYaw(Math.PI);
    player.m.position.set(0, 0, player.iz);
    camera.position.set(0, 3.2, currentRoom.d / 2 - .3);
    if (st && st.enter && (st.enter === (Sh === 'home' ? 'home' : Sh.id))) setTimeout(() => st.act(), 350);
  });
}

export function exitShop() {
  const Sh = player.inside;
  if (!Sh) return;
  fadeThen('', () => {
    interiorScene.remove(player.m);
    scene.add(player.m);
    player.inside = null;
    const o = Sh === 'home' ? places.home : Sh;
    player.x = o.x + o.nx * 1.5;
    player.z = o.z + o.nz * 1.5;
    setCameraYaw(Math.atan2(-o.nx, -o.nz) + Math.PI);
    camera.position.set(player.x + o.nx * 7, 4, player.z + o.nz * 7);
  });
}

export function talkKeeper() {
  const Sh = currentRoom.sh, T_ = currentRoom.T;
  const [who, hello] = shopKeepers[T_] || ['Esnaf', 'Buyur.'];
  const ch = [];
  for (const [it, pr] of (shopItems[T_] || [])) {
    ch.push({
      t: `${it} al (${pr} ₺)`,
      if: () => money >= pr,
      go: () => {
        addMoney(-pr);
        addItem(it);
        return [randomPick(['Afiyet olsun!', 'Güle güle kullan.', 'Hayırlı olsun abi.', 'Buyur, başka?'])];
      },
    });
  }
  if (Sh.id === 'mahmarket' && storyState.done.gulsumNeed && !storyState.done.gulsumBag) {
    ch.unshift({
      t: "Gülsüm Teyze'nin erzakını al (120 ₺)",
      if: () => money >= 120,
      go: () => {
        addMoney(-120);
        storyState.done.gulsumBag = true;
        addItem('Erzak poşeti');
        updateObjective();
        return ["Gülsüm Teyze için mi? Selam söyle, pirincini de koydum."];
      },
    });
  }
  if (T_ === 'berber') ch.unshift({ t: 'Saç ve sakal', go: () => barberMenu() });
  if (T_ === 'galeri') {
    ch.push({ t: 'Araç satın al', go: () => dealerMenu() });
    if (ownedVehicles.some(c => c !== player.car)) ch.push({ t: 'Aracımı sat', go: () => sellMenu() });
  }
  if (T_ === 'tamir' && Sh.id === 'kemal') {
    ch.push({
      t: 'Tamir işi var mı? (araba getir)',
      go: () => {
        if (places.repairJob) return ['Önce elindekini bitir.'];
        spawnRepairJob();
        return ['Var! Bir müşterinin arabası yolda kalmış. Haritada işaretli, getir buraya.'];
      },
    });
  }
  if (currentJob && currentJob.to === Sh) {
    ch.unshift({
      t: `${currentJob.item} teslim et`,
      go: () => {
        addMoney(currentJob.pay);
        const f = currentJob.from.name;
        setCurrentJob(null);
        updateSideJobText();
        return [`${f} mi yolladı? Sağ ol kardeşim.`];
      },
    });
  } else if (!currentJob && !['saglik', 'ofis'].includes(T_)) {
    ch.push({
      t: 'Teslimat işi var mı?',
      go: () => {
        const j = offerJob(Sh);
        if (!j) return ['Şu an yok.'];
        return [
          {
            t: `${j.to.name} için bir ${j.item} var, ${Math.round(j.d)} metre. ${j.pay} ₺ veririm.`,
            ch: [
              {
                t: 'Tamam, götürürüm.',
                go: () => {
                  setCurrentJob(j);
                  updateSideJobText();
                  return ['Eyvallah.'];
                },
              },
              { t: 'Şimdi olmaz.', go: () => ['Peki.'] },
            ],
          },
        ];
      },
    });
  }
  extraKeeperChoices(T_, Sh, ch);
  miniGameKeeperChoices(T_, Sh, ch);
  ch.push({ t: 'Sohbet et', go: () => [keeperChat(T_)] });
  ch.push({ t: 'Görüşürüz', go: () => [] });
  say(who + ' · ' + Sh.name, [{ t: hello, ch }]);
}

export function keeperChat(T_) {
  const base = [
    'Bu mahallede esnaflık zor iş, ama komşuluk var.', 'Kira, fatura... Allah kerim.',
    'Ferhat İnşaat\'ın adamları geçen gün yine geldi, ölçü aldılar.',
    'Hüsnü Amca olmasa bu mahalle çoktan dağılırdı.', 'Sarı Kadir\'den uzak dur evlat, faizi faiz doğurur.',
    'Gençler hep Yeşilce\'ye gidiyo, yeni siteler, kafeler...', 'Akşamları millet meydana iner, dükkân boşalır.',
  ];
  if (storyState.ending === 'zafer') {
    return randomPick(['Duydun mu, proje iptal! Sen yaptın bunu evlat.', 'Demir Oto açılmış, hayırlı olsun!']);
  }
  if (storyState.ending === 'yalniz') {
    return randomPick(['...Buyur. Başka bir şey?', 'Sizin gibilere satış yapmak zorundayız.']);
  }
  return randomPick(base);
}

export function spawnRepairJob() {
  const l = randomPick(buildingLots.filter(l => l.d !== 'sanayi'));
  const f = lotFront(l);
  clearParkingSpot(f.x + f.nx * (sidewalkWidth + 2.2), f.z + f.nz * (sidewalkWidth + 2.2));
  const c = makeParkedCar(f.x + f.nx * (sidewalkWidth + 2.2), f.z + f.nz * (sidewalkWidth + 2.2), f.nz
    ? Math.PI / 2
    : 0, { col: randomPick(carColors), name: 'Arızalı müşteri arabası' });
  c.keep = true;
  c.job = true;
  places.repairJob = c;
  toast('Tamir işi', 'Arabayı Kemal Usta\'ya getir');
}

export function updateInside(dt, ix, iz) {
  const Rm = currentRoom;
  const l = Math.hypot(ix, iz);
  if (l > .05) {
    const fx = Math.sin(cameraYaw), fz = Math.cos(cameraYaw);
    let vx = fx * iz - fz * ix, vz = fz * iz + fx * ix;
    const vl = Math.hypot(vx, vz) || 1;
    vx /= vl;
    vz /= vl;
    const sp = 3 * Math.min(1, l);
    let nx = player.ix + vx * sp * dt, nz = player.iz + vz * sp * dt;
    nx = Math.max(-Rm.w / 2 + .4, Math.min(Rm.w / 2 - .4, nx));
    nz = Math.max(-Rm.d / 2 + .4, Math.min(Rm.d / 2 - .4, nz));
    let ok = true;
    for (const [a, b, c, d] of Rm.obst) {
      if (nx > a - .3 && nx < b + .3 && nz > c - .3 && nz < d + .3) ok = false;
    }
    if (ok) {
      player.ix = nx;
      player.iz = nz;
    }
    player.h = Math.atan2(vx, vz);
    player.t += dt * 8;
    animateWalk(player.m, player.t, .6);
  } else {
    animateWalk(player.m, 0, 0);
  }
  player.m.position.set(player.ix, 0, player.iz);
  player.m.rotation.y += angleDiff(player.m.rotation.y, player.h) * Math.min(1, dt * 12);
  const dD = Math.hypot(Rm.door[0] - player.ix, Rm.door[1] - player.iz);
  const dK = Rm.keeper ? Math.hypot(Rm.keeper.position.x - player.ix, Rm.keeper.position.z - player.iz) : 99;
  const dDesk = places.desk && Rm.T === 'depo' ? Math.hypot(places.desk.x - player.ix, places.desk.z - player.iz) : 99;
  const dBed = Rm.T === 'home' ? Math.hypot(places.bed.x - player.ix, places.bed.z - player.iz) : 99;
  showPrompt(
    dialogue.open
      ? ''
      : dD < 1.6
        ? '<kbd>E</kbd>Dışarı çık'
      : dK < 3
        ? '<kbd>E</kbd>Konuş'
      : homePrompt()
        ? homePrompt()
      : dDesk < 2.2
        ? '<kbd>E</kbd>Masayı incele'
      : dBed < 2.2
        ? '<kbd>E</kbd>Uyu (sabaha kadar)'
      : Rm.T === 'home' && Math.hypot(-2 - player.ix, -.5 - player.iz) < 2.5 && storyState.ch <= 1
        ? '<kbd>E</kbd>Annenle konuş'
      : ''
  );
  if (Rm.keeper) {
    Rm.keeper.rotation.y = Math.atan2(player.ix - Rm.keeper.position.x, player.iz - Rm.keeper.position.z);
  }
  const cpos = new THREE.Vector3(player.ix * .35, 3.3, Rm.d / 2 - .4);
  if (player.iz > Rm.d / 2 - 3) cpos.set(-Math.sign(player.ix || 1) * (Rm.w / 2 - .6), 3.2, -Rm.d / 2 + .6);
  camera.position.lerp(cpos, Math.min(1, dt * 4));
  camera.lookAt(player.ix, 1.1, player.iz);
}

export function interactInside() {
  const Rm = currentRoom;
  const dD = Math.hypot(Rm.door[0] - player.ix, Rm.door[1] - player.iz);
  if (dD < 1.6) {
    exitShop();
    return;
  }
  if (Rm.keeper && Math.hypot(Rm.keeper.position.x - player.ix, Rm.keeper.position.z - player.iz) < 3) {
    talkKeeper();
    return;
  }
  if (Rm.T === 'depo' && Math.hypot(places.desk.x - player.ix, places.desk.z - player.iz) < 2.2) {
    const st = currentStep();
    if (st && st.desk) {
      st.act();
    } else {
      say('Barış', ['(Masada boş kâğıtlar var.)']);
    }
    return;
  }
  if (Rm.T === 'home') {
    if (homeInteract()) return;
    if (Math.hypot(places.bed.x - player.ix, places.bed.z - player.iz) < 2.2) {
      fadeThen('Uyudun… Sabah oldu.', () => {
        needs.hun = Math.max(0, needs.hun - 15);
        needs.su = Math.max(0, needs.su - 10);
        standUp();
        setClockMinutes(Math.floor(clockMinutes / 1440) * 1440 + 1440 + 8 * 60);
        saveGame();
        applyTime();
      });
      return;
    }
    if (storyState.ch <= 1 && Math.hypot(-2 - player.ix, -.5 - player.iz) < 2.5) {
      say('Annen Nermin', [randomPick([
            "Yemek ocakta oğlum, karnını doyur.",
            "Kemal Usta'ya git dedim, gittin mi?",
            "Baban da böyle geç gelirdi eve. Dikkat et kendine.",
          ])]);
    }
  }
}
