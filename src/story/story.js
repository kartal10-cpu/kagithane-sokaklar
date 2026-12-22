// Ana hikaye: bölümler, adımlar, hedefler ve araba takibi.
import { byId } from '../core/utils.js';
import { isTouch, scene } from '../core/renderer.js';
import { roadNodes, neighborhoodAt } from '../world/layout.js';
import { buildingLots, places, shops } from '../world/cityBuild.js';
import { createCarMesh } from '../world/models.js';
import { npcs, player, storyState, money } from '../core/state.js';
import { storyFlags, toast } from '../ui/dialogue.js';
import { findShop } from '../npc/npcs.js';
import { buildChapter } from './scriptRunner.js';
// Hikâye metinleri: data/story/. Yeni bölüm eklerken: chapters.json'a kart, aşağıya dosya, defineStory listesine sıra.
import chapterCards from '../../data/story/chapters.json';
import chapter1Data from '../../data/story/chapter1.json';
import chapter2Data from '../../data/story/chapter2.json';
import chapter3Data from '../../data/story/chapter3.json';
import chapter4Data from '../../data/story/chapter4.json';
import chapter5Data from '../../data/story/chapter5.json';
import chapter6Data from '../../data/story/chapter6.json';
import {
  currentJob,
  soundEffects,
  arriveAtKiosk,
  giveCg,
  playChapterCutscene,
  pitch,
  saveGame,
  sendMsg,
  spawnStoryCar,
  stopConvoy,
  unlockPointer,
} from '../game.js';

// ---------------- STORY ----------------
// step: {d, who|goto|enter|follow|match, tgt()->{x,z}, act()}

export let chapters = [];
// Hikâye JSON dosyalarının ({"action": "isim"}) ile çağırdığı, kod gerektiren olaylar ve hedefler.
const storyActions = {
  advance: () => advanceStory(),
  // Takipte araç bulunsun diye Cengo arabasını Jilet Modifiye'nin önüne bırakır
  gokhanCar: () => spawnStoryCar('jilet', "Cengo'nun Doğan'ı"),
  spawnTamerCar: () => spawnTamerCar(),
  removeVan: () => removeVan(),
  // 1. bölüm: Cengo CG'yi hediye eder, büfede motordan inilir; gece bilinmeyen numaradan mesaj gelir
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
  // Sıra chapters.json ile aynı olmalı; yeni bölüm hep sona eklenir. "BÖLÜM N" yazısı sıradan üretilir.
  const data = [
    chapter1Data,
    chapter2Data,
    chapter3Data,
    chapter4Data,
    chapter5Data,
    chapter6Data,
  ];
  chapters = data.map((d, i) => buildChapter({ ...chapterCards[i], k: 'BÖLÜM ' + (i + 1) }, d, storyActions));
}

// Bölümün kalıcı adı: araya bölüm eklenince numara kayar ama ad değişmez (telefon mesajları ve sinematikler bunu kullanır).
export const chapterKey = i => chapters[i] && chapters[i].key || String(i);

// Yazılmış bölümler bitince ch = bölüm sayısı olur ("devamı yakında"). Yeni bölüm eklenince o kayıt kendiliğinden yeni
// bölümden devam eder.
export function resumeChapter(ch, ending) {
  return ending ? chapters.length : Math.min(ch, chapters.length);
}

let doneCardPending = false; // bölüm bitti, "tamamlandı" kartı birazdan açılacak

export function advanceStory() {
  const ch = chapters[storyState.ch];
  storyState.st++;
  if (storyState.st >= ch.steps.length) {
    storyState.ch++;
    storyState.st = 0;
    storyState.free = true; // yeni bölüm kendiliğinden başlamaz, oyuncu isteyince başlar
    const done = storyState.ch - 1;
    doneCardPending = true;
    setTimeout(() => chapterDoneCard(done), 600);
    saveGame();
    updateObjective();
    return;
  }
  const st = ch.steps[storyState.st];
  if (st.onStart) st.onStart();
  updateObjective();
  saveGame();
}

// Bir bölüm bitince gösterilen ara ekran: "Bölüm 1 tamamlandı". Sonra oyuncu serbest kalır.
function chapterDoneCard(i) {
  doneCardPending = false;
  const c = chapters[i];
  soundEffects.sting();
  byId('cK').textContent = c.k + ' TAMAMLANDI';
  byId('cH').textContent = c.t;
  byId('cP').textContent = 'Cebinde ' + money + ' ₺ var. Mahalle senin, takıl kafana göre. ' + (
    i + 1 < chapters.length ? 'Hikâyeye devam: ' + storyKeyHint() + '.' : 'Yeni bölümler yakında.'
  );
  byId('card').style.display = 'flex';
  unlockPointer();
  byId('cB').onclick = () => {
    byId('card').style.display = 'none';
  };
}

export function chapterCard(i) {
  const c = chapters[i];
  soundEffects.sting();
  byId('cK').textContent = c.k;
  byId('cH').textContent = c.t;
  byId('cP').textContent = c.p;
  byId('card').style.display = 'flex';
  unlockPointer();
  byId('cB').onclick = () => {
    byId('card').style.display = 'none';
    if (c.on) c.on();
    updateObjective();
    playChapterCutscene(i);
  };
}

// ---------- serbest gezme ----------
// Oyuncu istediği an hikâyeyi bırakır, istediği an kaldığı yerden sürdürür. Serbestken currentStep() boş döner:
// işaret, ok, görev konuşması çıkmaz; taksit günü de işlemez (debt.js).
const storyKeyHint = () => isTouch ? 'telefonda Görevler' : 'J tuşu ya da telefonda Görevler';

// Yarım bırakılamayan adımlar: Cengo'yla sürüş, araba takibi, maç, süreli görev.
function busyStep() {
  const st = currentStep();
  return !!st && !!(st.motos || st.follow || st.match || st.limit);
}

export function toggleStory() {
  if (doneCardPending) return;
  if (!chapters[storyState.ch]) {
    toast('Yeni bölümler yakında', 'Şimdilik mahalle senin');
    return;
  }
  if (!storyState.free && busyStep()) {
    toast('Önce şu işi bitir', 'Sonra serbestsin');
    return;
  }
  storyState.free = !storyState.free;
  updateObjective();
  if (storyState.free) toast('Serbestsin', 'Hikâyeye dönmek için: ' + storyKeyHint());
  else if (storyState.st === 0) chapterCard(storyState.ch);
  else toast('Hikâyeye döndün', currentStep().d);
  saveGame();
}

export function currentStep() {
  if (storyState.free) return undefined;
  const c = chapters[storyState.ch];
  return c && c.steps[storyState.st];
}

export function updateObjective() {
  const c = chapters[storyState.ch];
  if (!c) {
    byId('oT').textContent = 'DEVAMI YAKINDA';
    byId('oD').textContent = 'Takıl kafana göre.';
    byId('oX').textContent = '';
    return;
  }
  if (storyState.free) {
    byId('oT').textContent = 'SERBEST';
    byId('oD').textContent = 'Hikâye: ' + (isTouch ? 'telefon › Görevler' : 'J');
    byId('oX').textContent = '';
    return;
  }
  const st = c.steps[storyState.st];
  byId('oT').textContent = c.k + ' · ' + c.t;
  byId('oD').textContent = st.d;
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

