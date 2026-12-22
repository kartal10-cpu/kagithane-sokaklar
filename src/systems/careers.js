// Meslekler: taksicilik, kuryelik, simit satma.
import { randomPick, random } from '../core/utils.js';
import { scene } from '../core/renderer.js';
import { neighborhoodAt } from '../world/layout.js';
import { places, shops } from '../world/cityBuild.js';
import { createPerson } from '../world/models.js';
import { bag, player } from '../core/state.js';
import { addItem, addMoney, say, toast } from '../ui/dialogue.js';
import { edgePosition } from '../npc/population.js';
import { sendMsg } from '../ui/phone.js';
import { setWaypoint } from '../ui/gps.js';
import { randomRange } from '../core/periodic.js';
import { msToKmh } from '../vehicles/vehicleModels.js';
import { speedLimitAt } from '../vehicles/police.js';
import { edgeAround } from '../npc/animals.js';
import { careerState } from '../player/stats.js';
import { skillLevel, addSkillXp } from '../player/skills.js';

// ---------- meslekler: taksi ----------
export const passengerLines = [
  ["Kardeşim Çeliktepe'ye, ama acelem var!"],
  ["Abi bu trafik hiç bitmiyor ya."],
  ["Klimayı açar mısın? Yok mu? Peki camı açalım."],
  ["Şuradan sağa dön, kestirmeden gidelim."],
  ["Oğlum askerde, ona hediye götürüyorum."],
  ["Bu mahallede doğdum büyüdüm, her taşını bilirim."],
  ["Yavaş git kardeşim, midem bulanıyor."],
];

export function sidewalkSpot(e, side) {
  const s = randomRange(10, e.len - 10);
  return edgePosition(e, s, 1, side * (e.r.w / 2 + 1.1));
}

export function taxiTick(dt) {
  if (!careerState.taxi) return;
  const c = player.car;
  const inTaxi = c && c.type === 'taxi' && c.owned;
  const F_ = careerState.fare;
  if (!F_) {
    if (!inTaxi) return;
    careerState.cool = (careerState.cool || 0) - dt;
    if (careerState.cool > 0) return;
    const e = edgeAround(player.x, player.z, 160, 420);
    if (!e || e.len < 24) return;
    const side = random() < .5 ? 1 : -1;
    const p = sidewalkSpot(e, side);
    const m = createPerson({ model: true });
    m.position.set(p.x, .16, p.z);
    const rushed = random() < .3;
    careerState.fare = {
      st: 'pickup',
      m,
      x: p.x,
      z: p.z,
      rushed,
      name: randomPick(['Yolcu', 'Teyze', 'Amca', 'Abla', 'Genç']),
      comfort: 100,
      dmg0: c.dmg,
    };
    setWaypoint({ x: p.x, z: p.z });
    sendMsg(
      'trafik',
      'Taksi çağrısı: ' +
        Math.round(Math.hypot(p.x - player.x, p.z - player.z)) +
        ' m uzakta bir yolcu bekliyor. Haritada mor işaret.'
    );
    return;
  }
  const tt = performance.now() / 1000;
  if (F_.st === 'pickup') {
    const u = F_.m.userData;
    u.armR.rotation.x = -2.6 + Math.sin(tt * 6) * .3;
    F_.m.rotation.y = Math.atan2(player.x - F_.x, player.z - F_.z);
    const d = Math.hypot(player.x - F_.x, player.z - F_.z);
    if (inTaxi && d < 9 && Math.abs(c.v) < 1) {
      scene.remove(F_.m);
      F_.st = 'ride';
      const e = edgeAround(player.x, player.z, 350, 900);
      const p = e ? sidewalkSpot(e, random() < .5 ? 1 : -1) : { x: places.home.x, z: places.home.z };
      F_.dx = p.x;
      F_.dz = p.z;
      F_.t0 = tt;
      F_.dist = Math.hypot(p.x - player.x, p.z - player.z);
      setWaypoint({ x: p.x, z: p.z });
      F_.dname = neighborhoodAt(p.x, p.z);
      toast(F_.name + ' bindi', F_.dname + "'na gidiyor" + (F_.rushed ? ' · acelesi var!' : ''));
      F_.talkT = 6;
    } else if (d > 700) {
      scene.remove(F_.m);
      careerState.fare = null;
    }
    return;
  }
  if (F_.st === 'ride') {
    if (!inTaxi) {
      toast('Yolcu indi', 'Taksiden çıktın, yolcu başka taksiye bindi');
      careerState.fare = null;
      return;
    }
    const kmh = Math.abs(c.v) * msToKmh, lim = speedLimitAt(c.x, c.z);
    if (kmh > lim + 15 && !F_.rushed) F_.comfort -= dt * 6;
    if (c.dmg > F_.dmg0 + .02) {
      F_.comfort -= 25;
      F_.dmg0 = c.dmg;
      toast('Yolcu: "Kardeşim dikkat et!"', '');
    }
    F_.talkT -= dt;
    if (F_.talkT <= 0) {
      F_.talkT = randomRange(14, 25);
      toast(
        F_.name,
        randomPick(F_.rushed ? [["Abi biraz bas, geç kalıyorum!"], ["Hadi hadi, yeşil yandı!"]] : passengerLines)[0]
      );
    }
    const d = Math.hypot(player.x - F_.dx, player.z - F_.dz);
    if (d < 10 && Math.abs(c.v) < 1) {
      const time = tt - F_.t0;
      const base = Math.round(35 + F_.dist * .2);
      let tip = F_.comfort > 85 ? Math.round(base * .15) : 0;
      if (F_.rushed && time < F_.dist / 12) tip += Math.round(base * .25);
      const tot = base + tip;
      addMoney(tot);
      careerState.earn.taxi += tot;
      addSkillXp('drive', 35);
      addSkillXp('ikna', 8);
      const m = createPerson({ model: true });
      m.position.set(F_.dx, .16, F_.dz);
      setTimeout(() => scene.remove(m), 5000);
      toast(
        'Yolculuk tamam · ₺ ' + tot,
        tip ? 'Bahşiş: ₺ ' + tip + (F_.comfort > 85 ? ' (rahat yolculuk)' : '') : 'Bahşiş yok · yolcu memnun değildi'
      );
      setWaypoint(null);
      careerState.fare = null;
      careerState.cool = 4;
    }
  }
}

// ---------- kuryelik ----------
export function courierTick() {
  if (!careerState.kurye || careerState.kjob) return;
  const L = shops.filter(s => s.type !== 'depo' && s.type !== 'ofis').map(s => [
    Math.hypot(s.x - player.x, s.z - player.z),
    s,
  ]).filter(a => a[0] > 220 && a[0] < 1000);
  if (!L.length) return;
  const [d, s] = randomPick(L);
  careerState.kjob = {
    to: s,
    pay: Math.round(50 + d * .18),
    item: randomPick(['paket', 'yemek siparişi', 'evrak zarfı', 'çiçek buketi', 'ilaç', 'koli']),
  };
  setWaypoint({ x: s.x, z: s.z });
  sendMsg(
    'trafik',
    `Kurye: ${careerState.kjob.item} → ${s.name}. Kapıya teslim · ₺ ${careerState.kjob.pay}${player.car&&player.car.type==='moto'?' (+%30 motor bonusu)':''}.`
  );
}

export function isNearCourierTarget() {
  const j = careerState.kjob;
  if (!j) return false;
  return Math.hypot(j.to.x - player.x, j.to.z - player.z) < 6 && (!player.car || Math.abs(player.car.v) < 1);
}

export function courierDeliver() {
  const j = careerState.kjob;
  const bonus = player.car && player.car.type === 'moto' ? 1.3 : 1;
  const tot = Math.round(j.pay * bonus);
  addMoney(tot);
  careerState.earn.kurye += tot;
  addSkillXp('drive', 15);
  careerState.kjob = null;
  setWaypoint(null);
  toast('Teslim edildi · ₺ ' + tot, bonus > 1 ? 'Motor bonusu dahil' : 'Sıradaki iş geliyor…');
  setTimeout(courierTick, 2500);
}

// ---------- simit satma ----------
export function simitTalk(p) {
  if (!(bag['Satılık simit'] > 0) || p.sit === undefined && false) return false;
  say(
    p.name,
    [
      {
        t: 'Simitçi! Ne var ne yok?',
        ch: [
          {
            t: 'Taze simit, tanesi 15 lira!',
            go: () => {
              const ok = random() < .45 + .06 * skillLevel('ikna');
              if (!ok) return [randomPick(['Yok sağ ol, şimdi yedim.', 'Diyetteyim evladım.', 'Sonra belki.'])];
              addItem('Satılık simit', -1);
              addMoney(15);
              careerState.earn.simit += 15;
              addSkillXp('ikna', 6);
              return [randomPick([
                  'Ver bir tane, sıcacık mı?',
                  'İki tane olsaydı… neyse bir tane ver.',
                  'Çaya iyi gider, ver bakalım!',
                ])];
            },
          },
          { t: 'Sohbet et', go: () => p.lines.map(l => l) },
        ],
      },
    ]
  );
  return true;
}
