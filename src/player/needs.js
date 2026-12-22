// Açlık ve susuzluk (su), yemek yeme ve içme.
import { byId } from '../core/utils.js';
import { bag, player } from '../core/state.js';
import { addItem, toast } from '../ui/dialogue.js';
import { keysDown, runToggle } from '../core/input.js';
import { needs } from './stats.js';
import { skillLevel } from './skills.js';

// ---------- açlık ve su ----------
// edibleItems: [tokluk, su]. İçecekler suyu doldurur.
export const edibleItems = {
  'Ekmek': [15, 0],
  'Simit': [20, 0],
  'Poğaça': [18, 0],
  'Sigara böreği': [25, 0],
  'Çikolata': [10, 0],
  'Su': [0, 35],
  'Tost': [30, 0],
  'Latte': [0, 18],
  'Limonata': [2, 28],
  'Çay': [0, 15],
  'Türk kahvesi': [0, 8],
  'Domates': [6, 0],
  'Biber': [5, 0],
  'Patlıcan': [5, 0],
  'Limon': [2, 0],
  'Portakal': [9, 8],
  'Elma': [9, 5],
  'Salatalık': [6, 6],
  'Kiraz': [10, 4],
  'Beyaz peynir': [20, 0],
  'Zeytin': [12, 0],
  'Bayram şekeri': [3, 0],
  'Dürüm': [45, 0],
  'Pide': [50, 0],
  'Balık ekmek': [45, 0],
  'Satılık simit': [20, 0],
};
export let needWarnings = {};

export function needTick(dt) {
  const run = (keysDown['shift'] || runToggle) && !player.car && !player.inside && (Math.abs(player.lastMove || 0) > 0);
  // Yavaş azalır: tokluk ~30 dakikada, su ~25 dakikada biter (koşarken biraz daha hızlı, dayanıklılık becerisi azaltır).
  needs.hun = Math.max(0, needs.hun - dt * 100 / (30 * 60) * (run ? 1.3 : 1));
  needs.su = Math.max(0, needs.su - dt * 100 / (25 * 60) * (run ? 1.5 * (1 - .08 * (skillLevel('stam') - 1)) : 1));
  for (const [k, lv, msg] of [
    ['hun', 25, 'Karnın acıktı · Y ile çantadan atıştır'],
    ['hun', 8, 'Çok açsın! Yavaşlıyorsun'],
    ['su', 20, 'Susadın · Y ile çantadan su iç ya da bakkaldan su al'],
    ['su', 8, 'Çok susadın, koşamıyorsun'],
  ]) {
    const key = k + lv;
    if (needs[k] < lv && !needWarnings[key]) {
      needWarnings[key] = true;
      toast(k === 'hun' ? 'Açlık' : 'Susuzluk', msg);
    }
    if (needs[k] > lv + 8) needWarnings[key] = false;
  }
  byId('nHun').style.width = needs.hun + '%';
  byId('nSu').style.width = needs.su + '%';
  byId('nHun').style.background = needs.hun < 20 ? '#e74c3c' : '#e0a02a';
  byId('nSu').style.background = needs.su < 20 ? '#e74c3c' : '#4aa8e0';
}

export const canRun = () => needs.su > 8;

export function eatItem(name) {
  const v = edibleItems[name];
  if (!v || !bag[name]) return false;
  addItem(name, -1);
  needs.hun = Math.min(100, needs.hun + v[0]);
  needs.su = Math.min(100, needs.su + v[1]);
  toast(name, (v[0] ? 'Tokluk +' + v[0] : '') + (v[0] && v[1] ? ' · ' : '') + (v[1] ? 'Su +' + v[1] : ''));
  return true;
}

export function snack() {
  const it = Object.keys(bag).filter(k => edibleItems[k] && bag[k] > 0);
  if (!it.length) {
    toast('Çantada yiyecek ya da içecek yok', 'Bakkaldan, marketten ya da pazardan al');
    return;
  }
  const want = needs.hun < needs.su ? 'h' : 'e';
  it.sort((a, b) => (edibleItems[b][want === 'h' ? 0 : 1]) - (edibleItems[a][want === 'h' ? 0 : 1]));
  eatItem(it[0]);
}
