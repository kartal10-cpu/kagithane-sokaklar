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
  sendMsg(CREDITOR, `${v.name} kahvenin önünde, anahtarı üstünde. Söz tutulunca mal da sahibine döner.`);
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
  if (day === t.due && hourOfDay() >= 9 && t.warned !== day) {
    t.warned = day;
    sendMsg(CREDITOR, randomPick([
        `Günaydın. Bugün taksit günü: ${lira(nextInstallment())}. Söz verenin yüzü öğlene kadar görünür.`,
        `${lira(nextInstallment())}. Bugün. Kahvedeyim. Ben kimseyi aramam, bekletirsen aratırım.`,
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
        ? `${c.name} artık benim kapımda. ${lira(nextInstallment())} getir, al git. Söz tutulmayınca mal konuşur.`
        : player.car && player.car.owned
          ? `Üstünde oturduğun için almadım, adam indirmek bana yakışmaz. Taksit gecikti, üstüne ${lira(LATE_FEE)} koydum.`
        : `Taksit gecikti, üstüne ${lira(LATE_FEE)} koydum. Alacak malın yok, geriye sözün kalıyor. Onu da harcama.`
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
  const text = `Taksit ${debtState().paid + 1}/${INSTALLMENTS.length}: ${lira(nextInstallment())} · ${dueText()}`;
  if (e.textContent !== text) e.textContent = text;
  e.classList.toggle('late', !waitingForFinale() && (debtState().late || debtState().due <= dayIndex()));
}

// ---------- alacaklıyla konuşma ----------
// Borç sürerken alacaklıya E ile konuşunca açılır. Borç yoksa false döner, sıradan sohbet yapılır.
export function debtTalk(n) {
  if (n.id !== CREDITOR || !debtActive()) return false;
  if (waitingForFinale()) {
    say(npcs[CREDITOR].name, [randomPick([
        'Son taksit en sonda ödenir. Hesabı kapatmanın da bir günü var.',
        'Bir taksit kaldı. Onu ben çağırınca getireceksin. Acele etme, kaçmıyor.',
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
        if (storyFlags.odedi) return ['Saydım, tamam. Senet senin. Sözünü tutan adamla hesabı kapatmak şereftir.'];
        return [randomPick([
            'Tamam. Bugün başın dik çıkarsın bu kapıdan. Yarın yine beklerim.',
            'Eksiksiz. Lafı çok adam gördüm, parasını getireni az.',
            'Makbuzun burada. Al, alnını karışlatma kimseye.',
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
        return ['Hepsi mi? ...Nereden geldiğini sormam, nereye gittiği belli. Al senedini.'];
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
        return ['Bir gün. Bir kere. İkincisini isteyen adamın yüzü eskir.'];
      },
    });
  }
  ch.push({ t: 'Sonra gelirim.', go: () => [] });
  const line = t.seized
    ? `${t.seized.name} kapımda duruyor. Paramı getirdin mi?`
    : t.late
      ? 'Geciktin. Borç gecikir, söz gecikmez. Anlat bakalım.'
    : randomPick(['Getirdin mi, yoksa yüzünü mü gösterdin?', 'Burak Bey. Lafla mı geldin, parayla mı?']);
  say(npcs[CREDITOR].name, [{ t: line, ch }]);
  return true;
}
