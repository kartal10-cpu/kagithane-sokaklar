// Oyunu kaydetme ve kayıttan yükleme (tarayıcının localStorage deposu).
import { reportError } from '../core/errors.js';
import { places } from '../world/cityBuild.js';
import { bag, player, storyState, clockMinutes, money, setClockMinutes, setMoney } from '../core/state.js';
import { addMoney, updateBagText, toast } from '../ui/dialogue.js';
import { currentStep, quests, updateObjective } from '../story/story.js';
import { currentJob, setCurrentJob } from './jobs.js';
import { oldChapterToQuests } from './oldChapters.js';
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
  updateReputationText,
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
export const SAVE_VERSION = 17;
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
  // 3 → 4: bisiklet oyundan kalktı, eldeki bisiklet silinir.
  data => {
    if (data.veh) data.veh = data.veh.filter(v => v.type !== 'bisiklet');
    return data;
  },
  // 4 → 5: taksi oyundan kalktı, eldeki taksinin parası (9.000 ₺) geri verilir.
  data => {
    const taxis = (data.veh || []).filter(v => v.type === 'taxi').length;
    if (taxis) {
      data.veh = data.veh.filter(v => v.type !== 'taxi');
      data.money += taxis * 9000;
    }
    if (data.ex && data.ex.earn) delete data.ex.earn.taxi;
    return data;
  },
  // 5 → 6: şehir yeniden küçüldü ve hikâye baştan yazıldı. Para, araçlar, eşyalar, beceriler ve dostluklar kalır;
  // hikâye 1. bölümden, oyuncu ve araçları evin önünden başlar.
  data => {
    const seized = data.f && data.f.taksit && data.f.taksit.seized; // el konmuş araç geri verilir
    if (seized) (data.veh = data.veh || []).push(seized);
    data.x = data.z = null;
    for (const v of data.veh || []) v.x = v.z = null;
    data.ch = data.st = 0;
    data.f = { itibar: Math.max(0, (data.f && data.f.itibar) || 0) };
    data.done = {};
    data.sig = {};
    data.ending = null;
    data.npcPos = {};
    data.wp = null;
    data.clock = Math.ceil((data.clock || 0) / 1440) * 1440 + 480; // ertesi sabah 08:00
    for (const item of ['İmza dosyası', 'Belge çantası', 'Yangın tüpü', 'Şanzıman dişlisi', 'Semaver', 'Fotoğraf albümü']) {
      if (data.bag) delete data.bag[item];
    }
    if (data.ex && data.ex.sq) data.ex.sq.a = null;
    if (data.ph) {
      data.ph.msgs = [];
      data.ph.sent = {};
      data.ph.met = { cengo: true, gulsum: true };
    }
    return data;
  },
  // 6 → 7: anne ve kız kardeş hikâyeden çıktı; kayıttaki mesajları, dostluk puanları ve yan görevi silinir.
  data => {
    const gone = ['anne', 'elif'], ex = data.ex || {}, ph = data.ph || {};
    if (ph.msgs) ph.msgs = ph.msgs.filter(m => !gone.includes(m.from));
    for (const id of gone) {
      for (const box of [ph.met, ex.rel, data.npcPos, data.f]) if (box) delete box[id];
    }
    if (ex.sq) {
      ex.sq.done = (ex.sq.done || []).filter(id => id !== 'elif');
      if (ex.sq.a && ex.sq.a.id === 'elif') ex.sq.a = null;
    }
    return data;
  },
  // 7 → 8: 1. bölüm baştan yazıldı, isimler değişti. 1. bölümdeki kayıt cezaevi kapısından başlar;
  // 2. bölümün başına Sabri'yle tanışma eklendiği için oradaki kayıt bir adım ileri kayar.
  data => {
    const ph = data.ph || {};
    ph.msgs = [];
    if (data.ch === 0) {
      data.st = 0;
      data.x = data.z = null;
      data.npcPos = {};
    } else if (data.ch === 1) {
      data.st++;
      if (ph.sent) ph.sent['taksit.0'] = ph.sent['taksit.1'] = true;
    }
    return data;
  },
  // 8 → 9: alttaki dört semt ve Telsizler kalktı, şehir 55 m aşağı kaydı. Oyuncu ve araçları evin (hikâyenin başındaysa
  // cezaevinin) önünden başlar; hikâyenin bir yere koyduğu kişiler şehirle birlikte kayar.
  data => {
    data.x = data.z = null;
    data.wp = null;
    for (const v of data.veh || []) v.x = v.z = null;
    if (data.ch === 0) {
      data.st = 0;
      data.npcPos = {};
    }
    for (const id in data.npcPos || {}) data.npcPos[id].z += 55;
    return data;
  },
  // 9 → 10: yollar daraldı, binalar yeniden dizildi. Oyuncu ve araçları evin önünden başlar.
  data => {
    data.x = data.z = null;
    data.wp = null;
    for (const v of data.veh || []) v.x = v.z = null;
    return data;
  },
  // 10 → 11: ev ve Çınaraltı İdare'ye, Jilet Modifiye Nurtepe'ye taşındı; 4. bölüme Sedat Abi adımı eklendi.
  data => {
    data.x = data.z = null;
    data.wp = null;
    for (const v of data.veh || []) v.x = v.z = null;
    if (data.ch === 3 && data.st >= 1) data.st++;
    return data;
  },
  // 11 → 12: 1. bölüme altı adım eklendi (Sedat Abi, Ali'nin topu, bakkal, park), adımların sırası kaydı.
  data => {
    if (data.ch === 0) {
      data.st = { 5: 6, 6: 9, 7: 13 }[data.st] || data.st;
      if (data.npcPos) delete data.npcPos.tuna; // artık evin önünde değil, Nurtepe'de
    }
    return data;
  },
  // 12 → 13: Okan'ın adı Yusuf oldu; Cengo artık iki CG ile kapıda bekliyor (bekleme adımı kalktı) ve birini Burak'a veriyor.
  data => {
    const rename = s => s.replace(/Okan'ın/g, "Yusuf'un").replace(/Okan'ı/g, "Yusuf'u").replace(/Okan/g, 'Yusuf');
    const veh = data.veh = data.veh || [], seized = data.f && data.f.taksit && data.f.taksit.seized;
    for (const v of seized ? [...veh, seized] : veh) v.name = rename(v.name);
    for (const m of data.ph && data.ph.msgs || []) m.t = rename(m.t);
    for (const item of Object.keys(data.bag || {})) {
      if (rename(item) === item) continue;
      data.bag[rename(item)] = data.bag[item];
      delete data.bag[item];
    }
    const sent = data.ph && data.ph.sent;
    if (sent) {
      if (sent['donus.6']) sent['donus.5'] = true;
      if (sent['donus.12']) sent['donus.11'] = true;
    }
    const atGate = data.ch === 0 && data.st <= 3;
    if (atGate) {
      if (data.st > 0) data.st = 1;
      data.x = data.z = null;
      data.npcPos = {};
      return data;
    }
    if (data.ch > 0 || data.st >= 13) data.f = { ...data.f, haydarBorc: true };
    if (data.ch === 0) data.st--;
    if (!veh.some(v => v.name === 'CG 125')) {
      veh.push({ type: 'moto', name: 'CG 125', col: '#b32b25', fuel: .8, dmg: 0, x: null, z: null });
    }
    return data;
  },
  // 13 → 14: Yusuf'un motoru artık Burak'a verilmiyor, Rıfat Usta'da kalıyor. Eldeki motor geri alınır, değeri (600 ₺) ödenir.
  data => {
    const isYusufs = v => !!v && v.name === "Yusuf'un motosikleti", debt = data.f && data.f.taksit;
    const seized = !!debt && isYusufs(debt.seized);
    if (seized) debt.seized = null;
    if (seized || (data.veh || []).some(isYusufs)) data.money += 600;
    data.veh = (data.veh || []).filter(v => !isYusufs(v));
    return data;
  },
  // 14 → 15: Burak'ın ilk kıyafeti ve saçı değişti (eşofman takımı, keko tıraşı). Mağazadan alınmış kıyafete dokunulmaz.
  data => {
    const look = data.ex && data.ex.look;
    if (!look) return data;
    if (look.shirt === '#2b3a4a') look.shirt = '#f2f0ea';
    if (look.jacket === '#3a2e24') Object.assign(look, { jacket: '#1d1e24', track: true });
    if (look.pants === '#24303e') Object.assign(look, { pants: '#1d1e24', legStripe: true });
    if (!look.hs || look.hs === 'short') look.hs = 'keko';
    return data;
  },
  // 15 → 16: gardiyanla vedalaşma adımı kalktı, dükkânlar haritaya dağıldı, telefondaki banka kalktı (hesaptaki para cebe
  // geçer, kredi borcu ondan düşülür, faturalar silinir).
  data => {
    if (data.ch === 0 && data.st > 0) data.st--;
    data.npcPos = {};
    data.wp = null;
    const old = data.ex && data.ex.bank;
    if (old) {
      data.money = Math.max(0, data.money + Math.max(0, (old.acct || 0) - (old.loan || 0)));
      Object.assign(old, { acct: 0, loan: 0, bills: [] });
    }
    return data;
  },
  // 16 → 17: bölümler kalktı, hikâye tek tek alınan işlere bölündü; taksit yerine istenince ödenen borç geldi.
  data => oldChapterToQuests(data),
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
    quest: storyState.quest,
    st: storyState.st,
    progress: storyState.progress,
    finished: storyState.finished,
    daily: storyState.daily,
    job: currentJob,
    f: storyState.f,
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
    /* npcPos: hikâye için yeri değişmiş karakterler (ör. sahadaki Gökhan) */ ex: {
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
  storyState.quest = quests[d.quest] ? d.quest : null;
  storyState.st = storyState.quest ? d.st : 0;
  storyState.progress = d.progress || {};
  storyState.finished = d.finished || {};
  storyState.daily = d.daily || null;
  setCurrentJob(d.job || null);
  Object.assign(storyState.f, d.f || {});
  setMoney(d.money);
  if (d.x == null) {
    // hikâyenin en başındaki kayıt cezaevi kapısından, diğerleri evin önünden başlar
    const spot = storyState.quest === 'acilis' && storyState.st === 0 ? places.prison : places.home;
    player.x = spot.x;
    player.z = spot.z;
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
  // Takip gibi yarım kalamayan adım, yüklenince geriden başlar ("resume": -1)
  if (st && st.resume) storyState.st += st.resume;
  if (d.veh) {
    d.veh.forEach(v => {
      if (v.x == null) {
        const sp = findCurbSpot(places.home.x, places.home.z, v.type === 'moto');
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
  updateReputationText();
}

{
  const H = window.claude && window.claude.hot;
  if (H && H.snapshot) H.snapshot(saveSnapshot);
}
