// Oyunu kaydetme ve kayıttan yükleme (tarayıcının localStorage deposu).
import { reportError } from '../core/errors.js';
import { places } from '../world/cityBuild.js';
import { bag, player, storyState, clockMinutes, money, setClockMinutes, setMoney } from '../core/state.js';
import { addMoney, updateBagText, toast } from '../ui/dialogue.js';
import {
  chapterCard,
  chapters,
  currentStep,
  resumeChapter,
  spawnCustomerCar,
  startFire,
  updateObjective,
} from '../story/story.js';
import {
  bank,
  sideQuestFlags,
  careerState,
  musicState,
  needs,
  ownedVehicles,
  phoneState,
  relationships,
  skills,
  sideQuest,
  sideQuestDefs,
  waypoint,
  weather,
  weatherTypes,
  addOwned,
  assignWaypoint,
  updateBadge,
  buildTeaStand,
  findCurbSpot,
  radioStation,
  rebuildPlayer,
  setRadioStation,
  setWeather,
  showSideQuestStep,
  npcOverrides,
  setNpcPosition,
} from '../game.js';

// ---------------- save / load ----------------
// Kayıt sürümü. Kaydın biçimini değiştirdiğinde (bir alanın adı ya da anlamı değişirse) bu sayıyı
// bir artır ve aşağıdaki saveMigrations listesine eski kaydı yeni biçime çeviren bir adım ekle.
export const SAVE_VERSION = 3;
// saveMigrations[n]: sürüm n olan kaydı sürüm n+1'e çevirir.
// Sürüm numarası olmayan kayıtlar (bu sistemden önceki kayıtlar) sürüm 0 sayılır.
const saveMigrations = [
  data => data, // 0 → 1: biçim aynı kaldı, sadece sürüm numarası eklendi.
  // 1 → 2: şehir küçüldü (CITY_SCALE). Eski konumlar yeni şehirde anlamsız: oyuncu evinin önünde,
  // araçları evin yakınındaki boş park yerlerinde başlar (loadGame boş konumu böyle doldurur).
  data => {
    data.x = data.z = null;
    for (const v of data.veh || []) v.x = v.z = null;
    return data;
  },
  // 2 → 3: enerji yerine su geldi (eski kayıtta su dolu başlar); kamyonet oyundan kalktı, eldeki kamyonet Tofaş Şahin olur.
  data => {
    const need = data.ex && data.ex.need;
    if (need) {
      delete need.en;
      need.su = 100;
    }
    for (const v of data.veh || []) {
      if (v.type === 'kamyonet') {
        v.type = 'sedan';
        v.name = 'Tofaş Şahin';
      }
    }
    return data;
  },
];

// Eski bir kaydı bugünkü biçime getirir.
export function migrateSave(data) {
  let version = typeof data.v === 'number' ? data.v : 0;
  if (version > SAVE_VERSION) {
    reportError('Kayıt', new Error(`Kayıt sürümü ${version}, oyunun bildiği en yeni sürüm ${SAVE_VERSION}`));
    // Açılışta başka bildirimler (hava, semt adı) üstüne binmesin diye biraz sonra göster
    setTimeout(() => toast('Kayıt daha yeni bir sürümden', 'Bazı şeyler eksik yüklenebilir.'), 4000);
    return data;
  }
  while (version < SAVE_VERSION) {
    data = saveMigrations[version](data);
    version++;
  }
  data.v = SAVE_VERSION;
  return data;
}

export function saveSnapshot() {
  return {
    v: SAVE_VERSION,
    ch: storyState.ch,
    st: storyState.st,
    f: storyState.f,
    done: storyState.done,
    sig: storyState.sig,
    ending: storyState.ending,
    money,
    x: player.inside ? (player.inside === 'home' ? places.home.x : player.inside.x) : player.x,
    z: player.inside ? (player.inside === 'home' ? places.home.z : player.inside.z) : player.z,
    clock: clockMinutes,
    bag: bag,
    own: false,
    veh: ownedVehicles.map(c => ({
      type: c.type,
      name: c.name,
      col: c.col,
      fuel: c.fuel,
      dmg: c.dmg,
      x: c.x,
      z: c.z,
      h: c.h,
      price: c.price,
    })),
    wx: { cur: weather.cur, acc: weather.acc, wet: weather.wet, next: weather.next, t: weather.tLeft },
    radio: radioStation,
    npcPos: npcOverrides,
    /* hikâye için yeri değişmiş karakterler (ör. Köşe Kafe önündeki Tuna) */ ex: {
      rel: relationships,
      sq: { done: [...sideQuest.done], a: sideQuest.active },
      fsq: sideQuestFlags,
      need: needs,
      sk: skills,
      look: places.look,
      furn: [...places.furn],
      bank: bank,
      earn: careerState.earn,
    },
    ph: {
      msgs: phoneState.msgs,
      met: phoneState.met,
      sent: phoneState.sent,
      stats: phoneState.stats,
      fines: phoneState.fines,
      wanted: phoneState.wanted,
    },
    wp: waypoint,
  };
}

export function saveGame() {
  try {
    localStorage.setItem('ks_save', JSON.stringify(saveSnapshot()));
  } catch (e) {
    toast('Oyun kaydedilemedi!', 'Tarayıcının depolama alanı dolu olabilir.');
    reportError('Kayıt', e);
  }
}

export function loadGame(d) {
  if (!d) return;
  d = migrateSave(d);
  storyState.ch = resumeChapter(d.ch, d.ending);
  storyState.st = d.st;
  Object.assign(storyState.f, d.f || {});
  storyState.done = d.done || {};
  storyState.sig = d.sig || {};
  storyState.ending = d.ending || null;
  setMoney(d.money);
  if (d.x == null) {
    player.x = places.home.x;
    player.z = places.home.z;
  } else {
    player.x = d.x;
    player.z = d.z;
  }
  setClockMinutes(d.clock || clockMinutes);
  for (const k in bag) delete bag[k];
  Object.assign(bag, d.bag || {});
  updateBagText();
  addMoney(0);
  const st = currentStep(); // reset transient steps
  /* müşteri arabası kayıtta tutulmaz: araba yeniden konur, "arabaya bin" adımından devam edilir */ if (
    st &&
    (st.car === 'cust' || st.needCar === 'cust')
  ) {
    storyState.st = chapters[storyState.ch].steps.findIndex(s => s.car === 'cust');
    spawnCustomerCar();
  } else if (st && st.resume) {
    storyState.st += st.resume;
  }
  /* takip adımı yüklenince bir adım geriden başlar */ if (st && st.desk) {
    storyState.st = chapters[storyState.ch].steps.findIndex(s => s.enter === 'depo');
  }
  if (storyState.ch === 4 && (storyState.st < 3 || (st && st.needCar === 'any'))) startFire();
  /* söndürdükten sonra yüklenirse kahve yeniden yanmasın */ if (storyState.ch === 4 && st && st.needCar === 'any') {
    storyState.st = 0;
  }
  if (d.veh) {
    d.veh.forEach(v => {
      if (v.x == null) {
        const sp = findCurbSpot(places.home.x, places.home.z, v.type === 'moto' || v.type === 'bisiklet');
        if (!sp) return;
        Object.assign(v, { x: sp.x, z: sp.z, h: sp.h });
      }
      addOwned(v);
    });
  } else if (d.own) {
    const sp = findCurbSpot(places.home.x, places.home.z);
    if (sp) {
      addOwned({
        type: 'sedan',
        name: 'Tofaş Şahin',
        col: '#b32b25',
        fuel: 1,
        dmg: 0,
        x: sp.x,
        z: sp.z,
        h: sp.h,
        price: 4000,
      });
    }
  }
  if (d.ph) {
    phoneState.msgs = d.ph.msgs || [];
    phoneState.met = d.ph.met || phoneState.met;
    phoneState.sent = d.ph.sent || {};
    phoneState.stats = d.ph.stats || phoneState.stats;
    phoneState.fines = d.ph.fines || 0;
    phoneState.wanted = d.ph.wanted || 0;
  }
  assignWaypoint(d.wp || null);
  if (d.npcPos) {
    for (const id in d.npcPos) {
      const q = d.npcPos[id];
      try {
        setNpcPosition(id, q.x, q.z);
      } catch (e) {
        reportError('kayıttan karakter yeri', e);
      }
    }
  }
  if (d.ex) {
    Object.assign(relationships, d.ex.rel || {});
    if (d.ex.sq) {
      sideQuest.done = new Set(d.ex.sq.done || []);
      if (d.ex.sq.a && sideQuestDefs[d.ex.sq.a.id]) {
        sideQuest.active = d.ex.sq.a;
        setTimeout(showSideQuestStep, 800);
      }
    }
    Object.assign(sideQuestFlags, d.ex.fsq || {});
    if (sideQuestFlags.cengoOcak) setTimeout(buildTeaStand, 500);
    Object.assign(needs, d.ex.need || {});
    Object.assign(skills, d.ex.sk || {});
    if (d.ex.look) {
      places.look = d.ex.look;
      rebuildPlayer();
    }
    places.furn = new Set(d.ex.furn || []);
    Object.assign(bank, d.ex.bank || {});
    Object.assign(careerState.earn, d.ex.earn || {});
  }
  if (d.wx && weatherTypes[d.wx.cur]) {
    setWeather(d.wx.cur, true);
    weather.acc = d.wx.acc || 0;
    weather.wet = d.wx.wet || 0;
    weather.next = d.wx.next || weather.next;
    weather.tLeft = d.wx.t || weather.tLeft;
  }
  if (d.radio != null) {
    setRadioStation(d.radio);
    musicState.st = d.radio;
  }
  updateBadge();
  updateObjective();
  // Bölümün ilk adımında kalmış kayıt: bölüm kartı yeniden açılır ki bölüm başında olması gerekenler (saat, karakter yerleri) olsun
  if (storyState.ch >= 5 && storyState.st === 0 && !storyState.ending) {
    setTimeout(() => chapterCard(storyState.ch), 800);
  }
}

{
  const H = window.claude && window.claude.hot;
  if (H && H.snapshot) H.snapshot(saveSnapshot);
}
