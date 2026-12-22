// Taksitli borç: Yusuf'un 5.000 ₺'lik senedi günlük taksitlere bölünür. Taksit kaçarsa alacaklı, oyuncunun
// aracına el koyar; borç ödenince geri verir.
import { byId, randomPick } from '../core/utils.js';
import { scene } from '../core/renderer.js';
import { money, npcs, parkedCars, player, storyState } from '../core/state.js';
import { addMoney, say, storyFlags, toast } from '../ui/dialogue.js';
import { findShop } from '../npc/npcs.js';
import { saveGame } from './save.js';
import { contacts, sendMsg } from '../ui/phone.js';
import { addOwned, findCurbSpot, ownedVehicles, parkHalfOnCurb } from '../vehicles/ownership.js';
import { dayIndex, hourOfDay } from './calendar.js';

// Taksitler gittikçe büyür: oyuncu ilk gün az kazanır. Toplamı 5.000.
export const INSTALLMENTS = [600, 800, 1000, 1200, 1400];
const LATE_FEE = 100;
// Alacaklının kimliği tek yerde: adı npcs.js ve phone.js'ten gelir.
const CREDITOR = 'kadir', CREDITOR_SHOP = 'emekli';
// Son taksit hikâyenin son bölümünde (sırası 14) ödenir; o güne kadar taksit günü işlemez.
const LAST_CHAPTER = 14;

const lira = n => '₺ ' + n.toLocaleString('tr-TR');
export const creditorName = () => contacts[CREDITOR].n;

// Borç 2. bölümde Sabri anlatınca (ilk adımdan sonra) başlar, son taksit ödenince biter.
export const debtActive = () => (storyState.ch > 1 || storyState.ch === 1 && storyState.st >= 1) && !storyFlags.odedi;
const waitingForFinale = () => debtState().paid === INSTALLMENTS.length - 1 && storyState.ch < LAST_CHAPTER;
export const installmentsPaid = () => debtActive() ? debtState().paid : storyFlags.odedi ? INSTALLMENTS.length : 0;

// Borcun durumu hikâye işaretleriyle birlikte kaydedilir (storyFlags.taksit).
//   paid: ödenen taksit sayısı · due: son ödeme günü · fee: gecikme cezası · seized: el konan araç
function debtState() {
  return storyFlags.taksit || (storyFlags.taksit = { paid: 0, due: dayIndex() + 1, fee: 0, late: false, seized: null });
}

export const nextInstallment = () => {
  const t = debtState();
  return (INSTALLMENTS[t.paid] || 0) + t.fee;
};

export function debtLeft() {
  if (!debtActive()) return 0;
  const t = debtState();
  return INSTALLMENTS.slice(t.paid).reduce((a, b) => a + b, 0) + t.fee;
}

export function dueText() {
  if (waitingForFinale()) return 'en son alınacak';
  const t = debtState(), days = t.due - dayIndex();
  if (t.late) return 'gecikti';
  if (storyState.free) return 'acelesi yok';
  return days <= 0 ? 'bugün son gün' : days === 1 ? 'yarına kadar' : days + ' gün';
}

// Hikâye günü ileri atlatınca (bölüm başı) son ödeme günü de o kadar kayar: oyuncu çalışamadığı günden geç kalmasın.
export function shiftDueDay(days) {
  if (debtActive()) debtState().due += days;
}

// ---------- ödeme ----------
export function payInstallment() {
  if (money < nextInstallment()) return false;
  addMoney(-nextInstallment());
  closeInstallment();
  return true;
}

// Alacaklı sıradaki taksiti siler (hikâyede iş karşılığı); para gitmez.
export function cancelInstallment() {
  if (debtActive()) closeInstallment();
}

function closeInstallment() {
  const t = debtState();
  t.paid++;
  t.fee = 0;
  t.late = false;
  t.due = Math.max(t.due, dayIndex()) + 1;
  if (t.paid >= INSTALLMENTS.length) storyFlags.odedi = true;
  returnVehicle();
  updateDebtText();
  saveGame();
}

export function payWholeDebt() {
  const left = debtLeft();
  if (money < left) return false;
  const t = debtState();
  addMoney(-left);
  t.paid = INSTALLMENTS.length;
  t.fee = 0;
  t.late = false;
  storyFlags.odedi = true;
  returnVehicle();
  updateDebtText();
  saveGame();
  return true;
}

// ---------- el koyma ----------
function seizeVehicle() {
  // en pahalı araç; içinde oturduğu araca dokunmaz
  const c = ownedVehicles.filter(v => v !== player.car).sort((a, b) => b.price - a.price)[0];
  if (!c) return null;
  debtState().seized = { type: c.type, name: c.name, col: c.col, fuel: c.fuel, dmg: c.dmg, price: c.price };
  scene.remove(c.m);
  parkedCars.splice(parkedCars.indexOf(c), 1);
  ownedVehicles.splice(ownedVehicles.indexOf(c), 1);
  return c;
}

function returnVehicle() {
  const t = debtState(), v = t.seized;
  if (!v) return;
  const s = findShop(CREDITOR_SHOP);
  const sp = findCurbSpot(s.x + s.nx * 5, s.z + s.nz * 5, v.type === 'moto') ||
    { x: s.x + s.nx * 6, z: s.z + s.nz * 6, h: 0 };
  parkHalfOnCurb(addOwned({ ...v, x: sp.x, z: sp.z, h: sp.h }), sp);
  t.seized = null;
  sendMsg(CREDITOR, `${v.name} kahvenin önünde, anahtarı üstünde. Bir daha geciktirme.`);
}

// ---------- saniyede bir ----------
export function debtTick() {
  if (!debtActive()) {
    if (storyFlags.taksit && storyFlags.taksit.seized) returnVehicle();
    updateDebtText();
    return;
  }
  if (waitingForFinale()) {
    updateDebtText();
    return;
  }
  const t = debtState(), day = dayIndex();
  // Serbest gezerken taksit günü işlemez: geçen her gün son ödeme gününü de ileri iter.
  if (t.freeDay != null) t.due += day - t.freeDay;
  if (storyState.free) {
    t.freeDay = day;
    updateDebtText();
    return;
  }
  delete t.freeDay;
  if (day === t.due && hourOfDay() >= 9 && t.warned !== day) {
    t.warned = day;
    sendMsg(CREDITOR, randomPick([
        `Taksit günü Burak Bey. ${lira(nextInstallment())}.`,
        `${lira(nextInstallment())}. Bugün. Kahvedeyim.`,
      ]));
  }
  if (day > t.due && !t.late) {
    t.late = true;
    t.fee = LATE_FEE;
    const c = seizeVehicle();
    toast('Taksiti kaçırdın', c ? `${c.name} Sabri'ye geçti` : 'Gecikme cezası: ' + lira(LATE_FEE));
    sendMsg(
      CREDITOR,
      c
        ? `${c.name} artık benim kapımda. ${lira(nextInstallment())} getir, al git.`
        : player.car && player.car.owned
          ? `Üstündeydin, indirmedim. Taksit gecikti, ${lira(LATE_FEE)} ekledim.`
        : `Taksit gecikti, ${lira(LATE_FEE)} ekledim. Bir daha olmasın.`
    );
    saveGame();
  }
  updateDebtText();
}

export function updateDebtText() {
  const e = byId('debt');
  const on = debtActive();
  e.style.display = on ? 'inline-block' : 'none';
  if (!on) return;
  const count = `Taksit ${debtState().paid + 1}/${INSTALLMENTS.length}`;
  // serbestken acelesi yok: sadece sayı yazar
  const text = storyState.free ? count : `${count}: ${lira(nextInstallment())} · ${dueText()}`;
  if (e.textContent !== text) e.textContent = text;
  const dueToday = !storyState.free && debtState().due <= dayIndex();
  e.classList.toggle('late', !waitingForFinale() && (debtState().late || dueToday));
}

// ---------- alacaklıyla konuşma ----------
// Borç sürerken alacaklıya E ile konuşunca açılır. Borç yoksa false döner, sıradan sohbet yapılır.
export function debtTalk(n) {
  if (n.id !== CREDITOR || !debtActive()) return false;
  if (waitingForFinale()) {
    say(npcs[CREDITOR].name, [randomPick([
        'Son taksitin günü var. Bekle.',
        'Bir taksit kaldı. Çağırınca getirirsin.',
      ])]);
    return true;
  }
  const t = debtState(), pay = nextInstallment(), left = debtLeft();
  const ch = [
    {
      t: `Taksiti öde (${lira(pay)})`,
      if: () => money >= pay,
      go: () => {
        payInstallment();
        if (storyFlags.odedi) return ['Tamam. Senet senin. Hesap kapandı.'];
        return [randomPick([
            'Tamam Burak Bey.',
            'Eksiksiz. Aferin.',
            'Al makbuzun.',
          ])];
      },
    },
  ];
  if (left > pay && storyState.ch >= LAST_CHAPTER) {
    ch.push({
      t: `Borcun hepsini kapat (${lira(left)})`,
      if: () => money >= left,
      go: () => {
        payWholeDebt();
        return ['Hepsi mi? ...Nereden bulduğunu sormam. Al senedini.'];
      },
    });
  }
  if (!t.late && !t.extra) {
    ch.push({
      t: 'Bir gün daha ver.',
      go: () => {
        t.extra = true;
        t.due++;
        updateDebtText();
        saveGame();
        return ['Bir gün. Bir kere.'];
      },
    });
  }
  ch.push({ t: 'Sonra gelirim.', go: () => [] });
  const line = t.seized
    ? `${t.seized.name} kapımda duruyor. Paramı getirdin mi?`
    : t.late
      ? 'Geciktin Burak Bey.'
    : randomPick(['Getirdin mi parayı?', 'Buyur Burak Bey.']);
  say(npcs[CREDITOR].name, [{ t: line, ch }]);
  return true;
}
