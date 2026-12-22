// Yan görevler.
import * as THREE from 'three';
import { randomPick, random } from '../core/utils.js';
import { scene } from '../core/renderer.js';
import { cityBlocks, roadEdges, stripX, sidewalkWidth, neighborhoodAt } from '../world/layout.js';
import { places, addCollider, lotFront, signTexture } from '../world/cityBuild.js';
import { obstacleAt } from '../world/collision.js';
import { personMaterial } from '../world/models.js';
import { bag, npcs, player, parkedCars, money } from '../core/state.js';
import { storyFlags, addItem, addMoney, say, toast } from '../ui/dialogue.js';
import { findShop } from '../npc/npcs.js';
import { edgePosition, makeParkedCar, clearParkingSpot } from '../npc/population.js';
import { enterOrExitCar } from '../core/input.js';
import { saveGame } from '../systems/save.js';
import { sariyerLots } from './story.js';
import { sendMsg } from '../ui/phone.js';
import { setWaypoint } from '../ui/gps.js';
import { randomRange } from '../core/periodic.js';
import { findCurbSpot } from '../vehicles/ownership.js';
import { animals, createCatMesh } from '../npc/animals.js';
import { addSkillXp } from '../player/skills.js';
import { sideQuestFlags, addRelationship } from '../npc/relationships.js';

// ---------- YAN GÖREVLER ----------
export const sideQuest = { active: null, done: new Set() };
export const sideQuestDefs = {
  cengo: {
    t: "Cengo'nun çay ocağı",
    intro: "Kardeşim bir hayalim var: Çınaraltı'nın yanına küçük bir ocak açacağım, dürümün yanına çay. Semaver lazım. Sanayi Çay Ocağı'nda ikinci el bir tane varmış. Alıp getirir misin? Parasını veririm, söz!",
    steps: [
      { d: "Sanayi Çay Ocağı'ndan semaveri al (₺ 300)", shop: 'sanayicay', buy: 300, item: 'Semaver' },
      { d: "Semaveri Cengo'ya götür", talk: 'cengo' },
    ],
    done: "Kardeşim bu semaver efsane! Çay ocağı yarından itibaren açık. Senin çayın bedava, ömür boyu! Al paranı da.",
    reward: () => {
      sideQuestFlags.cengoOcak = true;
      addMoney(300);
      addRelationship('cengo', 15);
      buildTeaStand();
    },
  },
  deniz: {
    t: 'Park temizliği',
    intro: "Burak, Değirmen Caddesi'nin yanındaki park çöp doldu. Belediye gelmiyor, biz temizleyelim mi? Parktaki 6 çöp torbasını topla, ben de gönüllüleri çağırayım.",
    steps: [{ d: 'Parktaki çöp torbalarını topla', collect: 6 }, { d: "Derya'ya dön", talk: 'deniz' }],
    done: "Harikasın! Parka bak, nefes aldı sanki. Mahalle bunu konuşacak, söz veriyorum.",
    reward: () => {
      addRelationship('deniz', 15);
      storyFlags.itibar++;
    },
  },
  husnu: {
    t: 'Eski fotoğraflar',
    intro: "Evlat, gençliğimizden bir fotoğraf albümü vardı, Moda Giyim'deki Nuri'ye emanet etmiştim. İçinde baban da var. Gidip alır mısın? Dizlerim tutmuyor.",
    steps: [
      { d: "Moda Giyim'den albümü al (çarşı)", shop: 'modagiyim', item: 'Fotoğraf albümü' },
      { d: "Albümü Hakan Abi'ye götür", talk: 'husnu' },
    ],
    done: "İşte bu… Bak bu baban, bıyıklı olan. Arkadaki de benim, gençken. Bu fotoğrafı sen al evlat, babanın yüzü hep evinde olsun.",
    reward: () => {
      addRelationship('husnu', 15);
      places.furn.add('tablo');
      addItem('Babanın fotoğrafı');
    },
  },
  ali: {
    t: 'Kayıp kedi',
    intro: "Abiii, Sarman kayboldu! Sarı, kuyruğu kalın. En son Sanayi tarafında görmüşler. Bulursan sana resmimi veririm!",
    steps: [{ d: "Sarman'ı Sanayi'de bul, Ali'ye getir", cat: true }],
    done: "SARMAAAN! Abi sen bir kahramansın! Al bu resmi ben yaptım. Bu sensin, süper kahraman Burak!",
    reward: () => {
      addRelationship('ali', 20);
      addItem("Ali'nin resmi");
    },
  },
  kemal: {
    t: 'Usta işi',
    intro: "Evlat, Sarıyer'de bir müşterinin şanzımanı dağıldı. Jilet Modifiye'den dişliyi al, arabayı da getir. Temiz iş olsun.",
    steps: [
      { d: "Jilet Modifiye'den şanzıman dişlisini al (₺ 400)", shop: 'jilet', buy: 400, item: 'Şanzıman dişlisi' },
      { d: "Müşteri arabasını Rıfat Usta'ya getir", tow: true },
    ],
    done: "Eline sağlık evlat. Al bu da senin payın. Elin yatkın, dilin de az. İyi çırak olur senden.",
    reward: () => {
      addRelationship('kemal', 15);
      addSkillXp('usta', 100);
      addMoney(1200);
    },
  },
};
export let sideQuestExtras = {};

export function startSideQuest(id) {
  sideQuest.active = { id, st: 0 };
  showSideQuestStep();
  saveGame();
}

export function currentSideQuestStep() {
  return sideQuest.active && sideQuestDefs[sideQuest.active.id].steps[sideQuest.active.st];
}

// Kayıp kedi Sarman için Sanayi'de, kaldırımda, önü açık bir yer seçer.
function catHidingSpot() {
  const spots = [];
  for (const e of roadEdges) {
    const off = e.r.w / 2 + sidewalkWidth * .8;
    for (let s = 5; s <= e.len - 5; s += 4) {
      const q = edgePosition(e, s, 1, off);
      if (
        neighborhoodAt(q.x, q.z) === 'Sanayi' &&
        cityBlocks.some(b => q.x > b.x0 && q.x < b.x1 && q.z > b.z0 && q.z < b.z1) &&
        !obstacleAt(q.x, q.z, .6)
      ) {
        spots.push({ e, off, q });
      }
    }
  }
  return randomPick(spots);
}

export function showSideQuestStep() {
  const s = currentSideQuestStep();
  if (!s) return;
  toast('Yan görev: ' + sideQuestDefs[sideQuest.active.id].t, s.d);
  if (s.shop) {
    const sh = findShop(s.shop);
    setWaypoint({ x: sh.x, z: sh.z });
  }
  if (s.talk) {
    const n = npcs[s.talk];
    if (n) setWaypoint({ x: n.x, z: n.z });
  }
  if (s.collect) {
    sideQuestExtras.trash = [];
    for (let i = 0; i < s.collect; i++) {
      const strip = randomPick(places.parkStrips);
      const z = randomRange(strip.z0 + 5, strip.z1 - 5);
      const x = stripX + (random() < .5 ? -1 : 1) * randomRange(1.6, 3.4);
      const m = new THREE.Mesh(new THREE.SphereGeometry(.38, 8, 6), personMaterial('#1f2a1f'));
      m.scale.set(1, 1.15, 1);
      m.position.set(x, .5, z);
      m.castShadow = true;
      scene.add(m);
      sideQuestExtras.trash.push(m);
    }
    setWaypoint({ x: stripX, z: sideQuestExtras.trash[0].position.z });
  }
  if (s.cat) {
    const { e, off, q } = catHidingSpot();
    const m = createCatMesh();
    m.traverse(o => {
      if (o.isMesh) o.material = personMaterial('#d9822b');
    });
    m.position.set(q.x, .16, q.z);
    const a = {
      kind: 'cat',
      m,
      e,
      s: 0,
      dir: 1,
      side: 1,
      off,
      st: 'sit',
      t: 1e9,
      ph: 0,
      free: true,
      follow: 0,
      v: .5,
      name: 'Sarman',
      keep: true,
      special: true,
    };
    animals.push(a);
    sideQuestExtras.cat = a;
    sendMsg('ali', `Abi Sarman'ı Sanayi'de, ${e.r.name} taraflarında görmüşler! Sarı kuyruklu, unutma!`);
  }
  if (s.tow) {
    const l = randomPick(sariyerLots());
    const sp = findCurbSpot(lotFront(l).x, lotFront(l).z) || { x: lotFront(l).x, z: lotFront(l).z, h: 0 };
    clearParkingSpot(sp.x, sp.z);
    const c = makeParkedCar(sp.x, sp.z, sp.h, {
      type: 'sedan',
      name: 'Şanzımanı dağılan Doğan',
      col: '#8a6a4a',
      fuel: .5,
    });
    c.keep = true;
    c.job = true;
    sideQuestExtras.car = c;
    setWaypoint({ x: sp.x, z: sp.z });
  }
}

export function nextSideQuestStep() {
  sideQuest.active.st++;
  if (sideQuest.active.st >= sideQuestDefs[sideQuest.active.id].steps.length) {
    return;
  }
  showSideQuestStep();
  saveGame();
}

export function finishSideQuest() {
  const id = sideQuest.active.id, q = sideQuestDefs[id];
  sideQuest.done.add(id);
  sideQuest.active = null;
  setWaypoint(null);
  const n = npcs[id];
  say(n ? n.name : '', [q.done], () => {
    q.reward();
    toast('Yan görev tamam: ' + q.t, 'İlişkin güçlendi');
    saveGame();
  });
}

export function sideQuestTalk(id) {
  const s = currentSideQuestStep();
  if (s && s.talk === id) {
    if (s.item && !bag[s.item]) {}
    const need = sideQuestDefs[sideQuest.active.id].steps[sideQuest.active.st - 1];
    if (need && need.item && !bag[need.item]) {
      say(npcs[id].name, ['Hani getirecektin? ' + need.item + ' sende değil gibi.']);
      return true;
    }
    if (need && need.item) addItem(need.item, -1);
    sideQuest.active.st++;
    finishSideQuest();
    return true;
  }
  return false;
}

export function sideQuestPrompt() {
  const s = currentSideQuestStep();
  if (!s || !s.shop) return '';
  const sh = findShop(s.shop);
  if (Math.hypot(sh.x - player.x, sh.z - player.z) < 4.5 && !player.car) {
    return '<kbd>E</kbd>' + (s.buy ? s.item + ' satın al (₺ ' + s.buy + ')' : s.item + '\'nü al');
  }
  return '';
}

export function sideQuestInteract() {
  const s = currentSideQuestStep();
  if (!s || !s.shop || player.car) return false;
  const sh = findShop(s.shop);
  if (Math.hypot(sh.x - player.x, sh.z - player.z) >= 4.5) return false;
  if (s.buy) {
    if (money < s.buy) {
      toast('Paran yetmiyor', '₺ ' + s.buy + ' lazım');
      return true;
    }
    addMoney(-s.buy);
  }
  addItem(s.item);
  say({ modagiyim: 'Tezgâhtar Nuri', sanayicay: 'Çaycı' }[s.shop] || 'Modifiyeci', [
    s.shop === 'modagiyim'
      ? 'Hakan Abi\'nin albümü mü? Al evladım, sararmış ama sağlam. Babanı çok severdim.'
      : 'Al bakalım, sağlam mal, garantisi bende.',
  ], () => nextSideQuestStep());
  return true;
}

export function sideQuestStepTick(dt) {
  const s = currentSideQuestStep();
  if (!s) return;
  if (s.collect && sideQuestExtras.trash) {
    for (let i = sideQuestExtras.trash.length - 1; i >= 0; i--) {
      const m = sideQuestExtras.trash[i];
      if (Math.hypot(m.position.x - player.x, m.position.z - player.z) < 1.8 && !player.car) {
        scene.remove(m);
        sideQuestExtras.trash.splice(i, 1);
        toast('Çöp torbası toplandı', (s.collect - sideQuestExtras.trash.length) + '/' + s.collect);
        if (sideQuestExtras.trash.length) {
          setWaypoint({ x: sideQuestExtras.trash[0].position.x, z: sideQuestExtras.trash[0].position.z });
        }
      }
    }
    if (!sideQuestExtras.trash.length) {
      sideQuestExtras.trash = null;
      nextSideQuestStep();
    }
  }
  if (s.cat && sideQuestExtras.cat) {
    const a = sideQuestExtras.cat;
    if (a.follow > 0) a.follow = 1e9;
    const n = npcs.ali;
    if (a.follow > 0 && n && Math.hypot(a.m.position.x - n.x, a.m.position.z - n.z) < 4.5) {
      scene.remove(a.m);
      animals.splice(animals.indexOf(a), 1);
      sideQuestExtras.cat = null;
      sideQuest.active.st++;
      say('Minik Ali', [sideQuestDefs.ali.done], () => {
        sideQuestDefs.ali.reward();
        sideQuest.done.add('ali');
        sideQuest.active = null;
        setWaypoint(null);
        toast('Yan görev tamam: Kayıp kedi', 'Ali seni süper kahraman ilan etti');
        saveGame();
      });
    }
  }
  if (s.tow && sideQuestExtras.car) {
    const k = findShop('rifat');
    if (
      player.car === sideQuestExtras.car &&
      Math.hypot(player.x - k.x, player.z - k.z) < 14 &&
      Math.abs(player.car.v) < 2
    ) {
      if (!bag['Şanzıman dişlisi']) {
        toast('Dişli eksik', 'Önce Jilet Modifiye\'den dişliyi al');
        return;
      }
      addItem('Şanzıman dişlisi', -1);
      enterOrExitCar();
      scene.remove(sideQuestExtras.car.m);
      parkedCars.splice(parkedCars.indexOf(sideQuestExtras.car), 1);
      sideQuestExtras.car = null;
      sideQuest.active.st++;
      finishSideQuest();
    }
  }
}

export function buildTeaStand() {
  if (teaStandBuilt) return;
  teaStandBuilt = true;
  const s = findShop('cinaralti');
  const x = s.x + s.nz * 6 + s.nx * 1.2, z = s.z - s.nx * 6 + s.nz * 1.2;
  const g = new THREE.Group();
  const st = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1, .8), personMaterial('#7a4a26'));
  st.position.y = .66;
  g.add(st);
  const sm = new THREE.Mesh(
    new THREE.CylinderGeometry(.18, .22, .55, 12),
    new THREE.MeshStandardMaterial({ color: 0xc9a43a, metalness: .7, roughness: .3 })
  );
  sm.position.set(-.3, 1.45, 0);
  g.add(sm);
  const [t] = signTexture("Cengo'nun Çay Ocağı", '#7a3b2e');
  const sg = new THREE.Mesh(
    new THREE.PlaneGeometry(2, .4),
    new THREE.MeshBasicMaterial({ map: t, side: THREE.DoubleSide })
  );
  sg.position.set(0, 2.2, 0);
  g.add(sg);
  g.position.set(x, .16, z);
  scene.add(g);
  addCollider({ x0: x - .8, x1: x + .8, z0: z - .4, z1: z + .4, h: 1.2, kind: 'ocak' });
}

export let teaStandBuilt = false;
