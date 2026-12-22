// Ana hikaye: bölümler, adımlar, hedefler, olaylar ve final.
import * as THREE from 'three';
import { byId, seededPick, seededRange } from '../core/utils.js';
import { scene } from '../core/renderer.js';
import { roadNodes, sidewalkWidth, neighborhoodAt } from '../world/layout.js';
import { buildingLots, places, shops, lotFront } from '../world/cityBuild.js';
import { createCarMesh } from '../world/models.js';
import { bag, npcs, player, storyState, money } from '../core/state.js';
import { storyFlags, messageLine, addItem, addMoney, say, toast } from '../ui/dialogue.js';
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
import chapter7Data from '../../data/story/chapter7.json';
import chapter8Data from '../../data/story/chapter8.json';
import chapter9Data from '../../data/story/chapter9.json';
import chapter10Data from '../../data/story/chapter10.json';
import chapter11Data from '../../data/story/chapter11.json';
import chapter12Data from '../../data/story/chapter12.json';
import chapter13Data from '../../data/story/chapter13.json';
import chapter14Data from '../../data/story/chapter14.json';
import finalData from '../../data/story/final.json';
import {
  currentJob,
  soundEffects,
  exitShop,
  enterOrExitCar,
  findCurbSpot,
  parkHalfOnCurb,
  ownedVehicles,
  makeParkedCar,
  clearParkingSpot,
  playChapterCutscene,
  playEndingCutscene,
  pitch,
  siteTarget,
  saveGame,
  spawnStoryCar,
  unlockPointer,
} from '../game.js';

// ---------------- STORY ----------------
// step: {d, who|goto|enter|multi|drive, tgt()->{x,z}, act()}

export let chapters = [];
// Hikâye JSON dosyalarının ({"action": "isim"}) ile çağırdığı, kod gerektiren olaylar ve hedefler.
const storyActions = {
  advance: () => advanceStory(),
  spawnCustomerCar: () => spawnCustomerCar(),
  // Araba teslim edildi: oyuncu içindeyse iner, araba kilitlenir ve oyuncu uzaklaşınca kalkar.
  lockCustomerCar: () => {
    const c = places.custCar;
    if (!c) return;
    if (player.car === c) {
      c.v = 0;
      enterOrExitCar();
    }
    c.locked = true;
    c.keep = false;
  },
  // Kemal Usta'nın çırağı bisikleti Demir Oto'nun önüne getirir (minibüs takibinde araç bulunsun).
  bikeToDemir: () => {
    const c = ownedVehicles.find(v => v.type === 'bisiklet');
    if (!c || c === player.car) return;
    const s = findShop('demir'), sp = findCurbSpot(s.x + s.nx * 5, s.z + s.nz * 5, true);
    if (!sp) return;
    c.x = sp.x;
    c.z = sp.z;
    c.h = sp.h;
    c.m.position.set(sp.x, 0, sp.z);
    c.m.rotation.set(0, sp.h, 0);
    parkHalfOnCurb(c, sp);
  },
  spawnVanEvent: () => spawnVanEvent(),
  removeVan: () => removeVan(),
  spawnFerhatCar: () => spawnFerhatCar(),
  spawnThiefVan: () => spawnThiefVan(),
  exitShop: () => exitShop(),
  startFire: () => startFire(),
  stopFire: () => stopFire(),
  hideHusnu: () => { npcs.husnu.m.visible = false; },
  showHusnu: () => { npcs.husnu.m.visible = true; },
  spawnCengoCar: () => spawnStoryCar('cinaralti', "Cengo'nun Doğan'ı"),
  petitionTalk: id => petitionTalk(id),
  finale: () => finale(),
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
    customerCar: () => places.custCar && { x: places.custCar.x, z: places.custCar.z },
    van: () => places.van && { x: places.van.m.position.x, z: places.van.m.position.z },
    // Gülbahçe halı sahası (maç başlayınca işaret kalkar)
    pitch: () => pitch.join ? null : { x: places.park.x, z: places.park.z + 32 },
    pitchSide: () => ({ x: places.park.x + 4, z: places.park.z + 32 - 15 }),
    site: () => siteTarget(),
    // Bölüm 14: belge çantasının bırakıldığı yer
    emanet: () => {
      if (storyFlags.emanet === 'ev') return { x: places.home.x, z: places.home.z };
      const s = findShop(
        { husnu: 'cinaralti', kemal: 'kemal', sukru: 'sukru', tuna: 'dem' }[storyFlags.emanet] || 'cinaralti'
      );
      return { x: s.x, z: s.z };
    },
  },
};

export function defineStory() {
  // Sıra chapters.json ile aynı olmalı; son bölüm her zaman final. "BÖLÜM N" yazısı sıradan üretilir.
  const data = [
    chapter1Data,
    chapter2Data,
    chapter3Data,
    chapter4Data,
    chapter5Data,
    chapter6Data,
    chapter7Data,
    chapter8Data,
    chapter9Data,
    chapter10Data,
    chapter11Data,
    chapter12Data,
    chapter13Data,
    chapter14Data,
    finalData,
  ];
  chapters = data.map((d, i) => buildChapter({ ...chapterCards[i], k: 'BÖLÜM ' + (i + 1) }, d, storyActions));
}

// Bölümün kalıcı adı: araya bölüm eklenince numara kayar ama ad değişmez (telefon mesajları ve sinematikler bunu kullanır).
export const chapterKey = i => chapters[i] && chapters[i].key || String(i);

// Yeni bölümler hep finalden hemen önce eklenir: finalde kalmış eski bir kayıt aynı numarayla ilk yeni bölümden devam eder.
// Hikâyesi bitmiş kayıt ise bitmiş kalır.
export function resumeChapter(ch, ending) {
  if (ending) return chapters.length;
  return Math.min(ch, chapters.length - 1);
}

export function petitionTalk(id) {
  const done = () => {
    storyState.sig[id] = true;
    const n = Object.keys(storyState.sig).length;
    toast(`İmza ${n}/5`, npcs[id].name);
    addItem('İmza dosyası', bag['İmza dosyası'] ? 0 : 1);
    if (n >= 5) advanceStory();
  };
  if (id === 'husnu') {
    return say(
      'Hüsnü Amca',
      [
        "İmza mı? Kırk yıldır bu kahvenin önünde çınar gölgesinde oturuyorum. Ver kalemi.",
        "(Hüsnü Amca titrek bir elle imzaladı.)",
      ],
      done
    );
  }
  if (id === 'kemal') {
    return say('Kemal Usta', ["Ferhat'a karşı mı? Ver bakayım. Hayri olsa ilk o imzalardı."], done);
  }
  if (id === 'sukru') {
    if (storyFlags.itibar >= 1) {
      return say('Bakkal Şükrü', ["Senin için imzalarım evlat. Borcunu ödeyen adama güvenilir."], done);
    }
    return say('Bakkal Şükrü', [
      "Valla... bilemedim. Ferhat'ın adamları müşteri getiriyo. Benim de ekmek param...",
      {
        t: "Şükrü kararsız.",
        ch: [
          {
            t: "\"Şükrü abi, veresiye defterini ben kapatırım (50 ₺), sen de imzala.\"",
            if: () => money >= 50,
            go: () => {
              addMoney(-50);
              storyFlags.itibar++;
              return [{ t: "Hmm... Peki! Ver şunu. Ama benden duymadın.", fn: done }];
            },
          },
          {
            t: "\"Ortabayır giderse sıra Çağlayan'a gelir.\"",
            go: () => [{ t: "...Haklısın. Kahrolsun. Ver kalemi.", fn: done }],
          },
        ],
      },
    ]);
  }
  if (id === 'yasar') {
    return say('Berber Yaşar', [
      "İmza mı? Önce şu saçına bak bi! Ankara'da kim kesti bunu, inşaat makinesi mi?",
      {
        t: "Önce tıraş, sonra imza. Kural bu.",
        ch: [
          {
            t: "Tıraş ol (100 ₺)",
            if: () => money >= 100,
            go: () => {
              addMoney(-100);
              if (player.m.userData.hair) player.m.userData.hair.scale.y = .75;
              return [
                "(Yaşar on beş dakika boyunca hem kesti hem de mahallenin bütün dedikodusunu anlattı.)",
                "İşte şimdi adama benzedin! Ver kalemi.",
                { t: "", fn: done },
              ];
            },
          },
          {
            t: "\"Yaşar abi, saçım sonra, mahalle şimdi.\"",
            go: () => [
              "Hah! Babası gibi inatçı. Peki, imzalıyorum ama haftaya tıraşa geleceksin!",
              { t: "", fn: done },
            ],
          },
        ],
      },
    ]);
  }
  if (id === 'gulsum') {
    if (!storyState.done.gulsumBag) {
      return say(
        'Gülsüm Teyze',
        [
          "Evladım, imza atarım da şu dizlerim... Mahalle Market'ten (Sarıyer) bir poşet erzak alacaktım, taşıyamıyorum.",
          "Sen alıp getirirsen, gönül rahatlığıyla imzalarım. Parası bende.",
        ],
        () => {
          addMoney(120);
          storyState.done.gulsumNeed = true;
          toast('Gülsüm Teyze için erzak', 'Mahalle Market');
        }
      );
    }
    return say(
      'Gülsüm Teyze',
      [
        "Getirdin mi? Allah razı olsun evladım. Annene selam söyle, Nermin bizim can dostumuzdur.",
        "(Gülsüm Teyze dualar ederek imzaladı.)",
      ],
      done
    );
  }
}

export function advanceStory() {
  const ch = chapters[storyState.ch];
  storyState.st++;
  if (storyState.st >= ch.steps.length) {
    storyState.ch++;
    storyState.st = 0;
    if (storyState.ch < chapters.length) {
      const done = storyState.ch - 1, next = storyState.ch;
      setTimeout(() => chapterDoneCard(done, () => chapterCard(next)), 600);
    }
    saveGame();
    updateObjective();
    return;
  }
  const st = ch.steps[storyState.st];
  if (st.onStart) st.onStart();
  if (st.multi) storyState.sig = storyState.sig || {};
  updateObjective();
  saveGame();
}

// Bir bölüm bitince gösterilen ara ekran: "Bölüm 1 tamamlandı". DEVAM ile sıradaki bölümün kartı açılır.
function chapterDoneCard(i, onContinue) {
  const c = chapters[i];
  soundEffects.sting();
  byId('cK').textContent = c.k + ' TAMAMLANDI';
  byId('cH').textContent = c.t;
  byId('cP').textContent = 'İlerlemen kaydedildi. Cebinde ' + money + ' ₺ var. Hikâye devam ediyor…';
  byId('card').style.display = 'flex';
  unlockPointer();
  byId('cB').onclick = () => {
    byId('card').style.display = 'none';
    onContinue();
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

export function currentStep() {
  const c = chapters[storyState.ch];
  return c && c.steps[storyState.st];
}

export function updateObjective() {
  const c = chapters[storyState.ch];
  if (!c) {
    byId('oT').textContent = 'SERBEST';
    byId('oD').textContent = 'Hikâye bitti. Kağıthane\'de yaşamaya devam: teslimat işleri, tamir işleri, mahalle.';
    byId('oX').textContent = '';
    return;
  }
  const st = c.steps[storyState.st];
  byId('oT').textContent = c.k + ' · ' + c.t;
  let d = st.d;
  if (st.multi) d += ` (${Object.keys(storyState.sig).length}/5)`;
  if (st.who === 'gulsum' || (st.multi && storyState.done.gulsumNeed && !storyState.done.gulsumBag)) {
    d += storyState.done.gulsumNeed && !storyState.done.gulsumBag
      ? ' · Gülsüm Teyze için Mahalle Market\'ten erzak al.'
      : '';
  }
  byId('oD').textContent = d;
}

export function stepTarget() {
  const st = currentStep();
  if (!st) return currentJob ? { x: currentJob.to.x, z: currentJob.to.z } : null;
  if (st.who && npcs[st.who]) return { x: npcs[st.who].x, z: npcs[st.who].z };
  if (st.multi) {
    if (storyState.done.gulsumNeed && !storyState.done.gulsumBag) {
      const s = findShop('mahmarket');
      return { x: s.x, z: s.z };
    }
    const r = st.multi.find(id => !storyState.sig[id]);
    return r ? { x: npcs[r].x, z: npcs[r].z } : null;
  }
  if (st.enter === 'home') return { x: places.home.x, z: places.home.z };
  if (st.enter) return { x: findShop(st.enter).x, z: findShop(st.enter).z };
  if (st.in && !player.inside) return { x: findShop(st.in).x, z: findShop(st.in).z };
  if (st.desk) return null;
  if (st.goto || st.tgt) return (st.goto || st.tgt)();
  return null;
}

// story helpers
// Müşteri arabalarının çıktığı yer: Sarıyer karesindeki ıhlamur tipi parseller (yoksa hepsi)
export function sariyerLots() {
  const all = buildingLots.filter(l => l.d === 'ihlamur');
  const s = all.filter(l => neighborhoodAt((l.x0 + l.x1) / 2, (l.z0 + l.z1) / 2) === 'Sarıyer');
  return s.length ? s : all;
}

export function spawnCustomerCar() {
  const ih = sariyerLots();
  const l = seededPick(ih);
  const f = lotFront(l);
  const x = f.x + f.nx * (sidewalkWidth + 2.2), z = f.z + f.nz * (sidewalkWidth + 2.2);
  clearParkingSpot(x, z);
  const c = makeParkedCar(x, z, f.nz ? Math.PI / 2 : 0, { col: '#7a8a9a', name: 'Müşteri arabası (Fiat Tempra)' });
  c.keep = true;
  c.story = 'cust';
  places.custCar = c;
}

export function spawnVanEvent() {
  const s = findShop('demir');
  const dep = findShop('depo');
  const start = nearestNode(s.x, s.z), goal = nearestNode(dep.x, dep.z);
  const path = findPath(start, goal);
  const m = createCarMesh({ van: true, col: '#2b2b2b' });
  places.van = { m, path, i: 0, x: start.x, z: start.z, goal: dep, v: 9 };
  m.position.set(start.x, 0, start.z);
}

// Takip edilen araç: bir dükkândan bir noktaya gider. done(yakın): yol bitince (yakın = oyuncu 70 m içinde).
function spawnChaseCar(from, to, model, done) {
  const start = nearestNode(from.x, from.z), goal = nearestNode(to.x, to.z);
  const m = createCarMesh(model);
  places.van = { m, path: findPath(start, goal), i: 0, x: start.x, z: start.z, goal: to, v: 9, done };
  m.position.set(start.x, 0, start.z);
}

export function spawnFerhatCar() {
  removeVan();
  spawnChaseCar(
    findShop('ferhat'),
    { x: 93, z: -200 },
    { col: '#0d0d0f' },
    close => {
      storyFlags.ferhatIzlendi = close;
      if (close) {
        toast('Araba kapalı arsaya girdi', 'Yahya Kemal');
      } else {
        toast('Gözden kaybettin', 'Ama yönünü gördün: Yahya Kemal');
      }
    }
  );
}

export function spawnThiefVan() {
  removeVan();
  spawnChaseCar(
    storyActions.targets.emanet(),
    findShop('depo'),
    { van: true, col: '#2b2b2b' },
    close => {
      storyFlags.delilKayip = !close;
      if (close) {
        toast('Minibüsün önünü kestin!', 'Çantayı geri aldın');
        addItem('Belge çantası');
      } else {
        toast('Minibüs kaçtı', 'Çanta gitti');
      }
    }
  );
}

export function finishChase(close) {
  const V = places.van;
  removeVan();
  if (V.done) {
    V.done(close);
  } else if (close) {
    storyFlags.depoBiliniyor = true;
    toast('Minibüs depoya girdi', 'Yıldırım Lojistik Deposu');
  } else {
    toast('Gözden kaybettin', 'Ama yönünü gördün: Sanayi');
  }
  advanceStory();
}

// Bölüm 8: hikâyedeki halı saha maçı bitti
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

// Işık hep sahnede durur (kullanılmazken gücü 0): ışık sayısı değişirse ekran kartı bütün programları baştan derler ve oyun donar.
const fireLight = new THREE.PointLight(0xff7a2a, 0, 40, 1);
scene.add(fireLight);
export let fire = null;

export function startFire() {
  const s = findShop('cinaralti');
  const g = new THREE.Group();
  const fm = new THREE.MeshBasicMaterial({ color: 0xff7a1a, transparent: true, opacity: .85 }),
    sm = new THREE.MeshBasicMaterial({ color: 0x333333, transparent: true, opacity: .45, depthWrite: false });
  const flames = [], smoke = [];
  for (let i = 0; i < 14; i++) {
    const f = new THREE.Mesh(new THREE.ConeGeometry(seededRange(.4, .9), seededRange(1.5, 3), 6), fm);
    f.position.set(
      s.fx - s.nx * seededRange(1, 4) + seededRange(-3, 3) * (s.nz ? 1 : 0),
      seededRange(.5, 4),
      s.fz - s.nz * seededRange(1, 4) + seededRange(-3, 3) * (s.nx ? 1 : 0)
    );
    g.add(f);
    flames.push(f);
  }
  for (let i = 0; i < 22; i++) {
    const p = new THREE.Mesh(new THREE.SphereGeometry(seededRange(1, 2.2), 8, 6), sm);
    p.position.set(s.fx, seededRange(4, 25), s.fz);
    p.userData.v = seededRange(1.5, 3);
    g.add(p);
    smoke.push(p);
  }
  const light = fireLight;
  light.intensity = 3;
  light.position.set(s.fx - s.nx * 2, 4, s.fz - s.nz * 2);
  scene.add(g);
  fire = { g, flames, smoke, light, s };
}

export function stopFire() {
  if (fire) {
    scene.remove(fire.g);
    fireLight.intensity = 0;
    fire = null;
  }
}

// ---------------- FİNAL ----------------
// Çanta çalındıysa ve Elif'in kopyaları yoksa kâğıt deliller mecliste kullanılamaz (tanıklar yine konuşur).
const papersLost = () => ! !(storyFlags.delilKayip && !storyFlags.dosya);
// Kadir'le "yangını konuşmayacağım" diye anlaşıldıysa bidon ve Rıza'nın ifadesi masaya konmaz.
const fireProof = () => !storyFlags.kadirAnlasma;
export const zaferScore = 8, kurtulusScore = 5;

export function councilScore() {
  const F = storyFlags, p = !papersLost();
  let n = 0;
  const add = (ok, k) => {
    if (ok) n += k || 1;
  };
  add(!F.rusvet, 2);
  add(F.kanit && p, 2);
  add(F.tanik);
  add(F.imzaBelediye);
  add(F.bidon && p && fireProof());
  add(F.riza && fireProof());
  add(F.sahteImza && p);
  add(F.ruhsatNot && p);
  add(F.dosya);
  add(F.santiyeFoto && p);
  add(F.santiyePaylas);
  add(F.kadirBelge && p);
  add(F.itibar >= 4);
  return n;
}

function councilEvidence() {
  const F = storyFlags, ex = [];
  if (F.delilKayip && F.dosya) {
    ex.push(
      messageLine('Elif', "(Elif kalın bir dosyayla kürsüye geldi) Asıllarını dün gece çaldılar. Kopyaları bende.")
    );
  }
  if (papersLost()) {
    ex.push("(Ellerin boş. Çantayı dün gece çaldılar. Ama salona baktın: anlatacak insanlar burada.)");
  } else {
    if (F.kanit) {
      ex.push(
        "Kadir'in defterini masaya koydun: sahte senetler, babanın hastanedeyken 'imzaladığı' senet, altında 'F.B. talimatı – dere hattı'."
      );
    }
    if (F.sahteImza) {
      ex.push(
        "Senedi, dilekçeyi ve hastane kaydını yan yana dizdin: aynı imza, kopyalanmış. Kırtasiyecinin ifadesi de altında."
      );
    }
    if (F.kadirBelge) {
      ex.push(
        "Son kâğıdı en üste koydun: \"Hayri Demir'in senedi benim talimatımla hazırlanmıştır. F.B.\" Ferhat Bey'in avukatı kalemini bıraktı."
      );
    }
    if (F.bidon && fireProof()) {
      ex.push("Yanık bidonu ve benzin fişini masaya koydun: Yıldırım Lojistik, saat 22.40. Yangından bir saat önce.");
    }
    if (F.ruhsatNot) {
      ex.push("Belediyenin kendi notunu okudun: \"Ferhat İnşaat'ın görüşü beklensin.\" Ön sıradaki memur önüne baktı.");
    }
    if (F.harita) {
      ex.push("Babanın haritasını açtın. Kırmızı çizgi, Dere Rezidans'ın tam altından geçiyordu. Salon buz kesti.");
    }
    if (F.santiyeFoto) {
      ex.push(
        "Şantiye fotoğraflarını tek tek çevirdin: onaylanmamış projenin yarısı bitmiş kanalı. \"Bu ne Ferhat Bey?\" dedi başkan."
      );
    }
  }
  if (F.santiyePaylas) {
    ex.push("Yahya Kemal'den gelenler ayağa kalktı. O gece çukuru kendi gözleriyle görmüşlerdi.");
  }
  if (F.riza && fireProof()) {
    ex.push(
      messageLine('Rıza', "Yangın gecesi minibüsü ben sürdüm. Benzini Kadir aldırdı. Emri kimin verdiğini de duydum.")
    );
  }
  if (F.tanik) {
    ex.push(
      messageLine(
        'Tuna',
        "(Tuna ayağa kalktı) Yangın gecesi Kadir'in adamlarını ben getirdim. Ferhat Bey 'boşaltın' dedi. Utanıyorum."
      )
    );
  }
  if (F.kemalAf) {
    ex.push(
      messageLine('Kemal Usta', "Hayri hastanedeyken bana da para teklif etti. Almadım ama sustum. Bugün susmuyorum.")
    );
  }
  return ex.map(l => typeof l === 'string' ? messageLine('', l) : l); /* anlatıcı cümlelerinde isim yazmasın */
}

// İtirafta geri verilen para: Tuna'nın 10.000'i (dosya karşılığı) ve/veya Ferhat'ın 15.000'i (harita karşılığı)
const bribeTotal = () => (storyFlags.haritaSatildi ? 15000 : 0) + (storyFlags.imzaBelediye ? 0 : 10000);
const openingWords = () => (
  {
    baba: "\"Ben Hayri Demir'in oğluyum. Babamın imzasını çaldılar. Bugün onu geri almaya geldim.\"",
    mahalle: "\"Bu mahalle bir proje değil. Burada kırk yıldır aynı masada çay içiliyor. Bu mahalle hepimizin.\"",
    dogru: "\"Size her şeyi anlatacağım. Kendi yanlışlarımla başlayarak.\"",
  }[storyFlags.soz]
);

export function finale() {
  const sc = councilScore();
  const lines = [
    messageLine('', "(Salon kalabalık. Başkan masaya vurdu: \"Dere Rezidans projesi hakkında söz almak isteyen?\")"),
    messageLine(
      'Ferhat Bey',
      "Sayın başkan, bu proje mahalleye değer katacak. Çürük binalar, plansız dükkânlar... Biz geleceği getiriyoruz."
    ),
    messageLine(
      'Deniz',
      storyFlags.rusvet
        ? "(Deniz salonun arkasında, kollarını kavuşturmuş, sana bakmıyor.)"
        : "Mahallenin söyleyecekleri var. Barış Demir söz istiyor."
    ),
  ];
  const choices = [];
  if (storyFlags.rusvet) {
    choices.push({
      t: "Ayağa kalk ve itiraf et: \"Ferhat'ın adamlarından para aldım. Geri veriyorum. Her şeyi anlatacağım.\"",
      go: () => {
        storyFlags.itiraf = true;
        addMoney(-Math.min(money, bribeTotal()));
        return [
          messageLine('', "(Salonda bir uğultu. Ferhat Bey'in yüzü bembeyaz.)"),
          ...councilEvidence(),
          { t: '', fn: () => endGame(sc >= kurtulusScore ? 'kurtulus' : 'yarim') },
        ];
      },
    });
  }
  choices.push({
    t: storyFlags.rusvet
      ? "Sessiz kal. Paranı al ve otur."
      : "Konuş: mahallenin hikâyesini, babanın dükkânını, yangını anlat.",
    go: () => {
      if (storyFlags.rusvet) {
        return [
          "(Sustun. Ferhat Bey sana bakıp hafifçe başını salladı. Hüsnü Amca başını öne eğdi.)",
          { t: '', fn: () => endGame('yalniz') },
        ];
      }
      const ex = [];
      if (openingWords()) ex.push(messageLine('Barış', openingWords()));
      ex.push(...councilEvidence());
      if (storyFlags.imzaBelediye) ex.push(messageLine('', "Beş esnafın imzalı dilekçesi başkanın önünde."));
      ex.push(
        messageLine(
          'Hüsnü Amca',
          "(Sargılı elini kaldırdı) Kırk yıldır bu mahalledeyim. Bu çocuk benim hayatımı kurtardı."
        )
      );
      return [...ex, { t: '', fn: () => endGame(sc >= zaferScore ? 'zafer' : 'yarim') }];
    },
  });
  say('Başkan', [...lines, { t: "Söz sende.", w: 'Başkan', ch: choices }]);
}

export function endGame(type) {
  storyState.ending = type;
  const E = {
    zafer: [
      'ZAFER',
      "Meclis projeyi oybirliğiyle reddetti. Kadir'in sahte senetleri savcılığa gitti, Ferhat İnşaat ihaleden men edildi. Demir Oto'nun kepengi yeniden açıldı; tabelayı Kemal Usta astı. Çınaraltı Kahvesi yeniden boyandı ve Hüsnü Amca'nın tabure yine aynı yerde. Deniz bir akşam kafesinin önünde sana bir kahve uzattı: \"Dere yatağını buldu, değil mi?\"",
    ],
    yarim: [
      'YARIM ZAFER',
      "Proje askıya alındı ama tamamen iptal edilmedi. Kadir mahalleden çekildi, borç meselesi kapandı. Mahalle sana minnettar ama yorgun. Demir Oto açık, Çınaraltı Kahvesi ayakta. Ferhat İnşaat'ın tabelası hâlâ derenin karşısında duruyor. Mücadele bitmedi; sadece biraz nefes alındı.",
    ],
    kurtulus: [
      'GEÇ GELEN DOĞRU',
      "İtirafın salonu sarstı. Parayı belediye kasasına bağışladın; delillerle birlikte proje iptal edildi. Cengo bir hafta seninle konuşmadı, sonra kahvede yanına oturup çayını uzattı. Deniz'in güvenini kazanmak daha uzun sürecek. Ama mahalle, hata yapıp geri döneni affetmeyi bilir.",
    ],
    yalniz: [
      'YALNIZ',
      "Proje onaylandı. İş makineleri Ortabayır'a girdi. Hesabında para var, ama Çağlayan'da selam veren kalmadı. Annen akşam yemeğinde gözlerini kaçırıyor. Cengo numaranı silmiş. Bir akşam derenin kenarında tek başına oturdun; su hâlâ akıyordu, ama artık başka bir yatakta.",
    ],
  }[type];
  setTimeout(
    () => {
      byId('cK').textContent = 'SON';
      byId('cH').textContent = E[0];
      byId('cP').textContent = E[1] + " (Oyun serbest modda devam ediyor.)";
      byId('card').style.display = 'flex';
      unlockPointer();
      byId('cB').onclick = () => {
        byId('card').style.display = 'none';
        playEndingCutscene(type);
      };
      storyState.ch = chapters.length;
      storyState.st = 0;
      updateObjective();
      saveGame();
      if (type === 'zafer' || type === 'yarim' || type === 'kurtulus') {
        addMoney(type === 'zafer' ? 3000 : 1000);
      }
    },
    500
  );
}
