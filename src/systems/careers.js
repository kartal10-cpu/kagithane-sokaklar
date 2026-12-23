// Meslekler: kuryelik, simit satma.
import { randomPick, random } from '../core/utils.js';
import { shops } from '../world/cityBuild.js';
import { bag, player } from '../core/state.js';
import { addItem, addMoney, say, toast } from '../ui/dialogue.js';
import { sendMsg } from '../ui/phone.js';
import { setWaypoint } from '../ui/gps.js';
import { careerState } from '../player/stats.js';
import { skillLevel, addSkillXp } from '../player/skills.js';
import { addDailyCount, dailyCount } from './jobs.js';

// ---------- kuryelik ----------
export const COURIER_LIMIT = 5; // günde en çok bu kadar paket
export function courierTick() {
  if (!careerState.kurye || careerState.kjob) return;
  if (dailyCount('kurye') >= COURIER_LIMIT) {
    careerState.kurye = false;
    toast('Bugünlük kurye bitti', 'Yarın sabah yine gel');
    return;
  }
  const L = shops.map(s => [
    Math.hypot(s.x - player.x, s.z - player.z),
    s,
  ]).filter(a => a[0] > 120);
  if (!L.length) return;
  const [d, s] = randomPick(L);
  careerState.kjob = {
    to: s,
    pay: Math.round(50 + d * .18),
    item: randomPick(['paket', 'yemek siparişi', 'evrak zarfı', 'çiçek buketi', 'koli']),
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
  addDailyCount('kurye');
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
