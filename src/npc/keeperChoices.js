// Dükkân sahipleriyle konuşmadaki ek seçenekler (yemek, çalışma).
import { clockMinutes, money, setClockMinutes } from '../core/state.js';
import { addItem, addMoney, fadeThen } from '../ui/dialogue.js';
import { applyTime } from '../systems/time.js';
import { randomRange } from '../core/periodic.js';
import { careerState, needs } from '../player/stats.js';
import { clothMenu } from '../player/appearance.js';
import { skillMultiplier, addSkillXp } from '../player/skills.js';
import { furnitureMenu } from '../player/home.js';
import { addDailyCount, dailyCount } from '../systems/jobs.js';

// ---------- dükkân sahiplerine ek seçenekler ----------
export function extraKeeperChoices(T_, Sh, ch) {
  if (T_ === 'giyim') ch.unshift({ t: 'Kıyafetlere bak', go: () => clothMenu() });
  if (Sh.id === 'ucuzcu') ch.unshift({ t: 'Ev eşyalarına bak', go: () => furnitureMenu() });
  if (Sh.type === 'market') {
    for (const [name, price] of [['Çiçek buketi', 120], ['Kolonya', 60]]) {
      ch.push({
        t: `${name} al (${price} ₺)`,
        if: () => money >= price,
        go: () => {
          addMoney(-price);
          addItem(name);
          return ['Mis gibi kokuyor, alan çok sevinecek!'];
        },
      });
    }
  }
  if (Sh.type === 'benzin') {
    ch.unshift({
      t: 'Sıcak dürüm al (70 ₺)',
      if: () => money >= 70,
      go: () => {
        addMoney(-70);
        addItem('Dürüm');
        return ['Acılı yaptım. Acısız istiyordun ama geçti artık.'];
      },
    });
  }
  const shift = (lab, pay, xpK, xp, earnK) => ({
    t: dailyCount('vardiya/' + Sh.id) ? `${lab} (yarın sabah yine)` : `${lab} (2 saat · ~₺ ${pay})`,
    if: () => needs.su >= 25 && !dailyCount('vardiya/' + Sh.id),
    go: () => {
      addDailyCount('vardiya/' + Sh.id);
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
  if (Sh.type === 'kahve' || Sh.type === 'cay') {
    ch.unshift(shift('Garson olarak çalış', 240, 'ikna', 25, 'garson'));
  }
  if (Sh.type === 'tamir') ch.unshift(shift('Atölyede çalış', 280, 'usta', 60, 'tamir'));
  if (Sh.type === 'bakkal') {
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
