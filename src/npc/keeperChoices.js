// Dükkân sahipleriyle konuşmadaki ek seçenekler (yemek, çalışma).
import { randomPick } from '../core/utils.js';
import { clockMinutes, money, setClockMinutes } from '../core/state.js';
import { addItem, addMoney, fadeThen } from '../ui/dialogue.js';
import { applyTime } from '../systems/time.js';
import { randomRange } from '../core/periodic.js';
import { careerState, needs } from '../player/stats.js';
import { clothMenu } from '../player/appearance.js';
import { skillMultiplier, addSkillXp } from '../player/skills.js';
import { furnitureMenu } from '../player/home.js';

// ---------- dükkân sahiplerine ek seçenekler ----------
export function extraKeeperChoices(T_, Sh, ch) {
  if (T_ === 'giyim') ch.unshift({ t: 'Kıyafetlere bak', go: () => clothMenu() });
  if (T_ === 'mobilya') ch.unshift({ t: 'Mobilyalara bak', go: () => furnitureMenu() });
  if (Sh.type === 'restoran') {
    ch.unshift(
      {
        t: 'Masaya otur, yemek ye (₺ 120)',
        if: () => money >= 120,
        go: () => {
          addMoney(-120);
          fadeThen('Afiyet olsun…', () => {
            needs.hun = 100;
            needs.su = Math.min(100, needs.su + 30);
            setClockMinutes(clockMinutes + (30));
            applyTime();
          });
          return [randomPick([
              'Afiyet olsun! Tatlıyı da ikram ettik.',
              'Mercimek çorbası, kuru fasulye, pilav… Doydun mu?',
              'Kebabı közde yaptık, bayılacaksın!',
            ])];
        },
      },
      {
        t: 'Paket al (₺ 70)',
        if: () => money >= 70,
        go: () => {
          addMoney(-70);
          addItem(
            Sh.id === 'durumcu' ? 'Dürüm' : Sh.id === 'pide' ? 'Pide' : Sh.id === 'balikci' ? 'Balık ekmek' : 'Dürüm'
          );
          return ['Paketin hazır, sıcak sıcak ye!'];
        },
      }
    );
  }
  const shift = (lab, pay, xpK, xp, earnK) => ({
    t: `${lab} (2 saat · ~₺ ${pay})`,
    if: () => needs.su >= 25,
    go: () => {
      const tip = Math.round(randomRange(0, .35) * pay / 10) * 10;
      const tot = Math.round(pay * (xpK === 'usta' ? skillMultiplier('usta', .1) : 1)) + tip;
      fadeThen('Vardiya…', () => {
        setClockMinutes(clockMinutes + (120));
        needs.su = Math.max(0, needs.su - 15);
        needs.hun = Math.max(0, needs.hun - 12);
        addMoney(tot);
        careerState.earn[earnK] += tot;
        addSkillXp(xpK, xp);
        applyTime();
      });
      return [`Eline sağlık! Bugünkü yevmiyen ₺ ${tot}${tip?' (bahşiş dahil)':''}.`];
    },
  });
  if (['kose', 'lezzet', 'dem', 'durumcu', 'pide', 'balikci'].includes(Sh.id)) {
    ch.unshift(shift('Garson olarak çalış', 240, 'ikna', 25, 'garson'));
  }
  if (Sh.type === 'tamir') ch.unshift(shift('Atölyede çalış', 280, 'usta', 60, 'tamir'));
  if (Sh.type === 'firin') {
    ch.unshift({
      t: 'Simit tablası al (₺ 100 · 20 simit)',
      if: () => money >= 100,
      go: () => {
        addMoney(-100);
        addItem('Satılık simit', 20);
        return ['Tablan hazır! Sokakta tanesini 15 liradan satabilirsin. Simiiiit!'];
      },
    });
  }
}
