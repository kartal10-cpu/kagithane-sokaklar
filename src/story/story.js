// Hikâye işleri: kimden alınır, hangi adımda, hedefler ve araba takibi.
import { byId } from '../core/utils.js';
import { scene } from '../core/renderer.js';
import { roadNodes, neighborhoodAt } from '../world/layout.js';
import { buildingLots, places, shops } from '../world/cityBuild.js';
import { createCarMesh } from '../world/models.js';
import { npcs, player, storyState } from '../core/state.js';
import { storyFlags, toast } from '../ui/dialogue.js';
import { findShop } from '../npc/npcs.js';
import { buildQuest } from './scriptRunner.js';
import {
  addReputation,
  currentJob,
  soundEffects,
  arriveAtKiosk,
  giveCg,
  phoneState,
  pitch,
  saveGame,
  sendMsg,
  spawnStoryCar,
  stopConvoy,
} from '../game.js';

// Hikâye metinleri: data/story/isler/. Her dosya bir iş; dosyanın adı işin kalıcı adıdır (kayıtta bu yazar).
const questFiles = import.meta.glob('../../data/story/isler/*.json', { eager: true, import: 'default' });

// ---------------- STORY ----------------
// step: {d, who|goto|enter|follow|match, tgt()->{x,z}, act()}

export const quests = {}; // iş adı → { id, no, t, giver, after, rep, gain, pay, invite, steps }
// Hikâye JSON dosyalarının ({"action": "isim"}) ile çağırdığı, kod gerektiren olaylar ve hedefler.
const storyActions = {
  advance: () => advanceStory(),
  // Takipte araç bulunsun diye Cengo arabasını Jilet Modifiye'nin önüne bırakır
  gokhanCar: () => spawnStoryCar('jilet', "Cengo'nun Doğan'ı"),
  spawnTamerCar: () => spawnTamerCar(),
  removeVan: () => removeVan(),
  // Açılış: Cengo CG'yi hediye eder, büfede motordan inilir; gece bilinmeyen numaradan mesaj gelir
  giveCg: () => giveCg(),
  arriveAtKiosk: () => arriveAtKiosk(),
  // Cengo'yla beraber sürülen yolun sonu: ikisi de iner
  stopConvoy: () => stopConvoy(),
  unknownMessage: () => sendMsg('bilinmeyen', 'Yarın seninle konuşmamız lazım.'),
  // { shop } / { place } / { nearestShopType } biçimindeki hedefleri haritadaki noktaya çevirir
  targetOf(spec) {
    if (spec.shop) {
      const s = findShop(spec.shop);
      return { x: s.x, z: s.z };
    }
    if (spec.place) {
      const p = places[spec.place];
      return { x: p.x, z: p.z };
    }
    if (spec.nearestShopType) {
      const g = shops.filter(s => s.type === spec.nearestShopType).sort((a, b) =>
        Math.hypot(a.x - player.x, a.z - player.z) - Math.hypot(b.x - player.x, b.z - player.z))[0];
      return { x: g.x, z: g.z };
    }
  },
  // hareket eden şeyler: JSON'da adıyla ("tgt": "van") çağrılır
  targets: {
    van: () => places.van && { x: places.van.m.position.x, z: places.van.m.position.z },
    // Emniyetevler halı sahası (maç başlayınca işaret kalkar)
    pitch: () => pitch.join ? null : { x: places.pitch.x, z: places.pitch.z },
    bufe: () => ({ x: places.bufe.x, z: places.bufe.z }),
    // evin önünde, kapının Gülsüm Teyze'den öteki yanı
    homeStreet: () => ({ x: places.home.x - places.home.nz * 5, z: places.home.z + places.home.nx * 5 }),
    // İdare'deki yeşil yolun ortası
    idarePark: () => {
      const s = places.parkStrips[0];
      return { x: (s.x0 + s.x1) / 2, z: (s.z0 + s.z1) / 2 };
    },
    pitchSide: () => ({ x: places.pitch.x + 4, z: places.pitch.z - 15 }),
  },
};

export function defineStory() {
  const list = Object.entries(questFiles).map(([path, data]) => ({ id: path.match(/([^/]+)\.json$/)[1], ...data }));
  for (const q of list.sort((a, b) => a.no - b.no)) quests[q.id] = buildQuest(q, storyActions);
}

// ---------- işin durumu ----------
// storyState.quest: elindeki iş (yoksa null: serbestsin) · progress: yarım bırakılan işlerin adımı · finished: bitenler
export const activeQuest = () => quests[storyState.quest] || null;

// Sahibinin sana verebileceği iş mi? (önceki işler bitmiş olmalı; itibar yetmese de listede kilitli görünür)
const isOffered = q => !!q.giver && !storyState.finished[q.id] && storyState.quest !== q.id &&
  (q.after || []).every(id => storyState.finished[id]);
export const questUnlocked = q => (storyFlags.itibar || 0) >= (q.rep || 0);
export const offeredQuests = () => Object.values(quests).filter(isOffered);

// Yarım bırakılan işe hem sahibinden hem sıradaki kişiden devam edilir.
export function questsOf(npcId) {
  return offeredQuests().filter(q => {
    const at = storyState.progress[q.id];
    return q.giver === npcId || at !== undefined && q.steps[at].who === npcId;
  });
}

// Yarım bırakılamayan adımlar: Cengo'yla sürüş, araba takibi, maç, süreli görev.
function busyStep() {
  const st = currentStep();
  return !!st && !!(st.motos || st.follow || st.match || st.limit);
}

export function pauseQuest() {
  const q = activeQuest();
  if (!q) return true;
  if (busyStep()) {
    toast('Önce şu işi bitir', currentStep().d);
    return false;
  }
  storyState.progress[q.id] = storyState.st;
  storyState.quest = null;
  updateObjective();
  saveGame();
  return true;
}

// İşe başlar ya da yarım kalan işe döner. npcId: konuştuğun kişi; sıradaki adım onunsa konuşma hemen açılır.
export function startQuest(id, npcId) {
  if (!pauseQuest()) return;
  storyState.quest = id;
  storyState.st = storyState.progress[id] || 0;
  delete storyState.progress[id];
  beginStep();
  const st = currentStep();
  if (npcId && st.who === npcId) st.act();
}

function beginStep() {
  const st = currentStep();
  if (st.onStart) st.onStart();
  const key = storyState.quest + '.' + storyState.st;
  if (st.msg && !phoneState.sent[key]) {
    phoneState.sent[key] = true;
    st.msg.forEach((m, i) => setTimeout(() => sendMsg(...m), 900 + i * 5200));
  }
  updateObjective();
  saveGame();
}

export function advanceStory() {
  const q = activeQuest();
  storyState.st++;
  if (storyState.st < q.steps.length) {
    beginStep();
    return;
  }
  storyState.finished[q.id] = true;
  storyState.quest = null;
  storyState.st = 0;
  if (q.giver) {
    soundEffects.sting();
    toast('İş tamam: ' + q.t, '+' + q.gain + ' itibar');
  }
  addReputation(q.gain);
  updateObjective();
  saveGame();
}

export function currentStep() {
  const q = activeQuest();
  return q ? q.steps[storyState.st] : undefined;
}

// Sol üstteki kutu: elindeki hikâye işi, yoksa dükkân işi, o da yoksa serbest.
export function updateObjective() {
  const q = activeQuest();
  byId('oT').textContent = q ? q.t : currentJob ? currentJob.t : 'SERBEST';
  byId('oD').textContent = q ? q.steps[storyState.st].d : currentJob ? currentJob.to.d : 'İş için ! olan yerlere uğra.';
  if (!q && !currentJob) byId('oX').textContent = '';
}

export function stepTarget() {
  const st = currentStep();
  if (!st) return currentJob ? { x: currentJob.to.x, z: currentJob.to.z } : null;
  if (st.who && npcs[st.who]) return { x: npcs[st.who].x, z: npcs[st.who].z };
  if (st.enter === 'home') return { x: places.home.x, z: places.home.z };
  if (st.enter) return { x: findShop(st.enter).x, z: findShop(st.enter).z };
  if (st.goto || st.tgt) return (st.goto || st.tgt)();
  return null;
}

// story helpers
// Müşteri arabalarının (yan görev) çıktığı yer: Sarıyer karesindeki ıhlamur tipi parseller (yoksa hepsi)
export function sariyerLots() {
  const all = buildingLots.filter(l => l.d === 'ihlamur');
  const s = all.filter(l => neighborhoodAt((l.x0 + l.x1) / 2, (l.z0 + l.z1) / 2) === 'Sarıyer');
  return s.length ? s : all;
}

// Takip edilen araç: bir dükkândan bir noktaya gider. done(yakın): yol bitince (yakın = oyuncu 70 m içinde).
function spawnChaseCar(from, to, model, done) {
  const start = nearestNode(from.x, from.z), goal = nearestNode(to.x, to.z);
  const m = createCarMesh(model);
  places.van = { m, path: findPath(start, goal), i: 0, x: start.x, z: start.z, goal: to, v: 9, done };
  m.position.set(start.x, 0, start.z);
}

export function spawnTamerCar() {
  removeVan();
  spawnChaseCar(findShop('jilet'), findShop('kuyumcu'), { col: '#0d0d0f' }, close => {
    storyFlags.arabaIzlendi = close;
    if (close) toast('Araba kuyumcunun arkasında durdu', 'Altın Kuyumcu');
    else toast('Gözden kaybettin', 'Ama yönünü gördün: çarşı, kuyumcu tarafı');
  });
}

export function finishChase(close) {
  const V = places.van;
  removeVan();
  V.done(close);
  advanceStory();
}

// Hikâyedeki halı saha maçı bitti
export function storyMatchEnd(a, b) {
  storyFlags.mac = a > b ? 'kazandi' : a < b ? 'kaybetti' : 'berabere';
  advanceStory();
}

export function removeVan() {
  if (places.van) {
    scene.remove(places.van.m);
    places.van = null;
  }
}

export function nearestNode(x, z) {
  let b = null, bd = 1e9;
  for (const n of roadNodes.values()) {
    const d = Math.hypot(n.x - x, n.z - z);
    if (d < bd) {
      bd = d;
      b = n;
    }
  }
  return b;
}

export function findPath(a, b) {
  const prev = new Map([[a.k, null]]);
  const q = [a];
  while (q.length) {
    const n = q.shift();
    if (n === b) break;
    for (const e of n.e) {
      const o = e.A === n ? e.B : e.A;
      if (!prev.has(o.k)) {
        prev.set(o.k, n);
        q.push(o);
      }
    }
  }
  const path = [];
  let c = b;
  while (c) {
    path.unshift(c);
    c = prev.get(c.k);
  }
  return path;
}

