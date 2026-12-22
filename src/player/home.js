// Ev ve mobilyalar.
import { randomPick } from '../core/utils.js';
import { places } from '../world/cityBuild.js';
import { player, clockMinutes, money, setClockMinutes } from '../core/state.js';
import { addMoney, fadeThen, toast } from '../ui/dialogue.js';
import { currentRoom } from '../world/interiors.js';
import { applyTime } from '../systems/time.js';
import { saveGame } from '../systems/save.js';
import { phoneState } from '../ui/phone.js';
import { weather, weatherTypes } from '../world/weather.js';
import { dayIndex } from '../systems/calendar.js';
import { needs } from './stats.js';
import { addSkillXp } from './skills.js';

// ---------- mobilya ----------
export const furnitureCatalog = [
  ['tv', 'Televizyon', 1500, 'Haberleri izle, vakit geçir'],
  ['koltuk', 'Koltuk takımı', 2500, 'Otur, dinlen'],
  ['buzdolabi', 'Buzdolabı', 2000, 'Günde bir kez bedava atıştırmalık'],
  ['yatak', 'Ortopedik yatak', 1200, 'Rahat bir uyku'],
  ['hali', 'Kilim', 600, 'Eve sıcaklık katar'],
  ['kitaplik', 'Kitaplık', 900, 'Kitap oku (İkna +)'],
  ['konsol', 'Oyun konsolu', 1800, 'Oyna, eğlen'],
  ['saksi', 'Saksı çiçekleri', 150, 'Ev şenlensin'],
  ['tablo', 'Tablo', 300, 'Duvara renk'],
];

export function furnitureMenu() {
  const L = furnitureCatalog.filter(f => !places.furn.has(f[0]));
  return [
    {
      t: L.length
        ? 'Neye bakmıştınız? Teslimat ve kurulum bizden.'
        : 'Eviniz tamam görünüyor! Yeni ürün gelince haber veririz.',
      ch: L.slice(0, 7).map(f => ({
        t: `${f[1]} · ₺ ${f[2].toLocaleString('tr-TR')}`,
        if: () => money >= f[2],
        go: () => {
          addMoney(-f[2]);
          places.furn.add(f[0]);
          saveGame();
          return [`Hayırlı olsun! ${f[1]} bir saate kadar evinizde. (${f[3]})`];
        },
      })).concat([{ t: 'Vazgeç', go: () => [] }]),
    },
  ];
}

export function homeFurniture(add, w, d) {
  const F_ = places.furn;
  if (F_.has('hali')) add(3.4, .02, 2.4, '#8a2a22', 0, .02, 0, false);
  if (F_.has('tv')) {
    add(1.6, .9, .08, '#111', -w / 2 + .15, 1.4, 0, false);
    add(.6, .5, 1.6, '#5a3a2a', -w / 2 + .4, .25, 0);
  }
  if (F_.has('koltuk')) {
    add(2.6, .5, .9, '#6a4a7a', -w / 2 + 3.2, .25, -1.6);
    add(2.6, .6, .25, '#6a4a7a', -w / 2 + 3.2, .7, -2.0);
  }
  if (F_.has('buzdolabi')) add(.8, 1.9, .7, '#e8e8e8', w / 2 - .6, .95, -d / 2 + 1.2);
  if (F_.has('kitaplik')) add(1.4, 2, .35, '#6a4a32', w / 2 - 2.4, 1, -d / 2 + .25);
  if (F_.has('konsol')) add(.5, .12, .35, '#222', -w / 2 + .4, .56, .5, false);
  if (F_.has('saksi')) {
    add(.35, .35, .35, '#a0522d', w / 2 - .5, .18, d / 2 - .5);
    add(.5, .6, .5, '#3a7a3a', w / 2 - .5, .65, d / 2 - .5, false);
  }
  if (F_.has('tablo')) add(1.2, .8, .05, '#c9a43a', 0, 1.8, -d / 2 + .05, false);
  if (F_.has('yatak')) add(2.1, .25, 2.3, '#4a6a9a', w / 2 - 1.4, .62, d / 2 - 2.2, false);
}

export const homeSpots = {
  tv: [-3.6, 0],
  koltuk: [-2.3, -1.2],
  buzdolabi: [4.6, -3.3],
  kitaplik: [3.1, -3.9],
  konsol: [-4.9, .5],
};

export function homePrompt() {
  if (!currentRoom || currentRoom.T !== 'home') return '';
  for (const k in homeSpots) {
    if (!places.furn.has(k)) continue;
    const [x, z] = homeSpots[k];
    if (Math.hypot(x - player.ix, z - player.iz) < 1.6) {
      return '<kbd>E</kbd>' +
        {
          tv: 'Televizyon izle',
          koltuk: 'Koltuğa otur',
          buzdolabi: 'Buzdolabından atıştır',
          kitaplik: 'Kitap oku',
          konsol: 'Oyun oyna',
        }[k];
    }
  }
  return '';
}

export function homeInteract() {
  if (!currentRoom || currentRoom.T !== 'home') return false;
  for (const k in homeSpots) {
    if (!places.furn.has(k)) continue;
    const [x, z] = homeSpots[k];
    if (Math.hypot(x - player.ix, z - player.iz) >= 1.6) continue;
    const day = dayIndex();
    if (k === 'tv') {
      fadeThen('Haberler…', () => {
        setClockMinutes(clockMinutes + (30));
        applyTime();
      });
      setTimeout(() => toast('Haber bülteni', randomPick([
            'Kentsel dönüşüm tartışmaları sürüyor.',
            'Yarın hava ' + weatherTypes[weather.next].n.toLowerCase() + ' olacak.',
            'Emniyetevler halı saha turnuvası başlıyor!',
          ])), 900);
    } else if (k === 'koltuk') {
      toast('Koltuğa gömüldün', 'Biraz dinlendin');
    } else if (k === 'buzdolabi') {
      if (phoneState.sent['fr' + day]) {
        toast('Buzdolabı boş', 'Yarın Gülsüm Teyze yine bir şeyler bırakır');
      } else {
        phoneState.sent['fr' + day] = 1;
        needs.hun = Math.min(100, needs.hun + 40);
        needs.su = Math.min(100, needs.su + 40);
        toast('Gülsüm Teyze\'nin dolmaları ve soğuk su!', 'Tokluk +40 · Su +40');
      }
    } else if (k === 'kitaplik') {
      if (phoneState.sent['bk' + day]) {
        toast('Bugün yeterince okudun', '');
      } else {
        phoneState.sent['bk' + day] = 1;
        fadeThen('Kitap okuyorsun…', () => {
          setClockMinutes(clockMinutes + (45));
          applyTime();
        });
        addSkillXp('ikna', 40);
      }
    } else if (k === 'konsol') {
      fadeThen('Bir maç daha…', () => {
        setClockMinutes(clockMinutes + (60));
        applyTime();
      });
      setTimeout(
        () => toast(randomPick(['Kazandın!', 'Kıl payı kaybettin.', 'Minik Ali\'ye yenildin!']), 'Moral yerinde'),
        900
      );
    }
    return true;
  }
  return false;
}
