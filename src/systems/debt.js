// Borçlar: Yusuf'un Sabri'ye olan 5.000 ₺'lik senedi ve CG'nin Haydar'a olan 2.000 ₺'si. Süresi, faizi ve el koyması
// yoktur (Kartal'ın isteği): oyuncu istediği zaman, istediği kadar öder.
import { byId, randomPick } from '../core/utils.js';
import { money, storyState } from '../core/state.js';
import { addMoney, say, storyFlags, toast } from '../ui/dialogue.js';
import { saveGame } from './save.js';
import { sendMsg } from '../ui/phone.js';
import { jobDay } from './jobs.js';
import { addReputation } from './reputation.js';
import { questChoices } from '../npc/workOffers.js';

const REMIND_DAYS = 4; // Haydar kaç günde bir mesaj atar
const CREDITORS = {
  kadir: {
    total: 5000,
    started: () => !!storyState.finished.sabri,
    ask: ['Getirdin mi parayı?', 'Buyur Burak Bey.', 'Defter açık, Burak Bey.'],
    paid: ['Tamam Burak Bey.', 'Eksiksiz. Aferin.', 'Al makbuzun.'],
    closed: ['Tamam. Senet senin. Hesap kapandı.', 'Yusuf bir defter bıraktıysa... Neyse. Güle güle.'],
  },
  haydar: {
    total: 2000,
    started: () => !!storyFlags.haydarBorc,
    ask: ['Altındaki motor benim param. Getirdin mi?', 'Cengo mu yolladı seni? Para nerede?', 'Say bakalım İdareli.'],
    paid: ['(Paraya tükürüp saydı.) Devamı gelsin.', 'İyi. Bacakların sağlam kaldı.', 'Yazdım. Unutmam.'],
    closed: ['Hesap temiz. Motor artık senin.', 'Cengo\'ya söyle, bir daha gelirse kapıyı kırar girerim.'],
  },
};

const lira = n => '₺ ' + n.toLocaleString('tr-TR');
// Ödenen para hikâye işaretleriyle birlikte kaydedilir: storyFlags.odenen = { kadir: 0, haydar: 0 }
const paidTo = () => storyFlags.odenen || (storyFlags.odenen = {});

export function debtLeft(id) {
  const c = CREDITORS[id];
  return c.started() ? Math.max(0, c.total - (paidTo()[id] || 0)) : 0;
}

// Borçtan parasız düşer (hikâyede iş karşılığı).
export function cutDebt(id, amount) {
  if (!debtLeft(id)) return;
  paidTo()[id] = Math.min(CREDITORS[id].total, (paidTo()[id] || 0) + amount);
  updateDebtText();
}

function pay(id, amount) {
  addMoney(-amount);
  cutDebt(id, amount);
  const c = CREDITORS[id], closed = !debtLeft(id);
  if (closed) {
    addReputation(5);
    setTimeout(() => toast('Borç kapandı', '+5 itibar'), 1500);
  }
  saveGame();
  return closed ? c.closed : [randomPick(c.paid), `Kaldı ${lira(debtLeft(id))}.`];
}

// Alacaklıya E ile konuşunca açılır. Borç yoksa false döner, sıradan sohbet yapılır.
export function debtTalk(n) {
  if (!CREDITORS[n.id] || !debtLeft(n.id)) return false;
  const left = debtLeft(n.id);
  const amounts = [250, 1000].filter(a => a < left);
  const ch = [
    ...questChoices(n.id),
    ...amounts.map(a => ({ t: `${lira(a)} öde`, if: () => money >= a, go: () => pay(n.id, a) })),
    { t: `Hepsini kapat (${lira(left)})`, if: () => money >= left, go: () => pay(n.id, left) },
    { t: 'Sonra gelirim.', go: () => [] },
  ];
  say(n.name, [{ t: randomPick(CREDITORS[n.id].ask), w: `${n.name} · borç ${lira(left)}`, ch }]);
  return true;
}

// Saniyede bir: Haydar arada bir kendini hatırlatır, ama motora dokunmaz.
export function debtTick() {
  updateDebtText();
  if (!debtLeft('haydar')) return;
  if (storyFlags.haydarGun == null) storyFlags.haydarGun = jobDay();
  if (jobDay() - storyFlags.haydarGun < REMIND_DAYS) return;
  storyFlags.haydarGun = jobDay();
  sendMsg('haydar', randomPick([
    `${lira(debtLeft('haydar'))}. Unuttum sanma.`,
    'Motor güzel mi? Param daha güzeldi.',
    'Nurtepe\'deyim. Yolunu biliyorsun.',
  ]));
}

export function updateDebtText() {
  const e = byId('debt'), left = debtLeft('kadir') + debtLeft('haydar');
  e.style.display = left ? 'inline-block' : 'none';
  if (left) e.textContent = `Borç ${lira(left)}`;
}
