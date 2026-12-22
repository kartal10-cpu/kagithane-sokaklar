// Yetenekler ve seviyeleri (sürüş, dayanıklılık, ikna, ustalık).
import { toast } from '../ui/dialogue.js';
import { skills } from './stats.js';

// ---------- yetenekler ----------
export const skillNames = { drive: 'Sürüş', stam: 'Dayanıklılık', ikna: 'İkna', usta: 'Ustalık' };
export const skillThresholds = [0, 120, 350, 800, 1600];
export const skillLevel = k => {
  let l = 1;
  for (let i = 1; i < skillThresholds.length; i++) {
    if (skills[k] >= skillThresholds[i]) l = i + 1;
  }
  return l;
};
export const skillMultiplier = (k, p) => 1 + (skillLevel(k) - 1) * p;

export function addSkillXp(k, v) {
  const before = skillLevel(k);
  skills[k] += v;
  const after = skillLevel(k);
  if (after > before) {
    toast(
      skillNames[k] + ' seviye ' + after + '!',
      {
        drive: 'Araç daha hızlı ve çevik',
        stam: 'Daha uzun ve hızlı koşarsın',
        ikna: 'Pazarlık ve ikna şansın arttı',
        usta: 'Tamir işleri daha çok kazandırır',
      }[k]
    );
  }
}
