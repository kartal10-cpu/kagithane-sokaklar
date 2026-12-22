// Hikâye motoru: data/story/ altındaki JSON dosyalarını okuyup oyunun konuşma sistemine (say) çevirir.
// JSON sadece veri tutar; "parası yetiyor mu", "itibar +1", "çantaya ekmek koy" gibi şeyler
// burada küçük kurallarla koda dönüşür. JSON biçiminin açıklaması: data/story/README.md
import { money, storyState, clockMinutes, setClockMinutes } from '../core/state.js';
import { storyFlags, addItem, addMoney, say, toast } from '../ui/dialogue.js';
import { clearNpcOverride, setNpcPosition, findShop } from '../npc/npcs.js';
import { cancelInstallment, contacts, debtLeft, installmentsPaid, nextInstallment, payInstallment, shiftDueDay } from '../game.js';

// ---------------- koşullar ----------------
// { flag: "kanit" }                 → işaret açıksa (true / 0'dan farklı / boş değil)
// { flag: "yol", is: "kanit" }      → işaret tam olarak bu değerse
// { flag: "itibar", atLeast: 2 }    → işaret en az bu sayıysa
// { money: 5000 }                   → en az bu kadar para varsa
// { installment: true }             → sıradaki taksiti ödeyecek para varsa
// { installmentsPaid: 1 }           → en az bu kadar taksit ödendiyse
// { hourBefore: 21 }                → saat 21:00'den önceyse
// { not: {...} }, { any: [...] }, { all: [...] } → değil / herhangi biri / hepsi
export function check(cond) {
  if (cond.not) return !check(cond.not);
  if (cond.any) return cond.any.some(check);
  if (cond.all) return cond.all.every(check);
  if (cond.money != null && money < cond.money) return false;
  if (cond.installment && money < nextInstallment()) return false;
  if (cond.installmentsPaid != null && installmentsPaid() < cond.installmentsPaid) return false;
  if (cond.hourBefore != null && clockMinutes % 1440 >= cond.hourBefore * 60) return false;
  if (cond.flag != null) {
    const v = storyFlags[cond.flag];
    if ('is' in cond) return v === cond.is;
    if (cond.atLeast != null) return v >= cond.atLeast;
    return !!v;
  }
  return true;
}

// ---------------- etkiler ----------------
// Yazıldıkları sırayla uygulanır.
//   money: 60 / -50              → para ekle / düş
//   flags: { itibar: 1 }         → sayıysa ekle, değilse (true/false/yazı) olduğu gibi ata
//   payInstallment: true         → sıradaki taksiti öde (systems/debt.js)
//   installmentOff: true         → sıradaki taksit parasız silinir
//   item: "Ekmek"                → çantaya 1 tane ekle
//   item: ["Yangın tüpü", -2]    → çantaya bu kadar ekle (eksi: çıkar)
function applyEffects(effects) {
  for (const [key, value] of Object.entries(effects)) {
    if (key === 'money') addMoney(value);
    else if (key === 'payInstallment') payInstallment();
    else if (key === 'installmentOff') cancelInstallment();
    else if (key === 'item') { if (Array.isArray(value)) addItem(value[0], value[1]); else addItem(value); }
    else if (key === 'flags') {
      for (const [flag, change] of Object.entries(value)) {
        if (typeof change === 'number') storyFlags[flag] = (storyFlags[flag] || 0) + change;
        else storyFlags[flag] = change;
      }
    } else console.warn('[Kağıthane] Bilinmeyen etki:', key);
  }
}

// Yazının içindeki {money} → oyuncunun o anki parası (ör. 1.650), {debt} → kalan borç
function fillText(text) {
  return text
    .replace('{money}', () => money.toLocaleString('tr-TR'))
    .replace('{debt}', () => debtLeft().toLocaleString('tr-TR'));
}

// ---------------- konuşma satırları ----------------
//   "yazı"                        → konuşmayı başlatan kişi söyler
//   { who: "Derya", t: "yazı" }    → başka biri söyler ("who": "" → konuşmayı başlatan kişi)
//   { t, effects }                → satır görünürken etkiler uygulanır (t yoksa sessizce uygulanır)
//   { t, choices: [...] }         → oyuncuya seçenek sunulur
//   { call: "cengo" }            → bu kişi arar: telefon çalar, oyuncu açınca konuşma sürer
//   { when, then: [...], else: [...] } → koşula göre farklı satırlar
function compileLines(lines) {
  const out = [];
  for (const line of lines) {
    if (line && typeof line === 'object' && line.when) out.push(...compileLines(check(line.when) ? (line.then || []) : (line.else || [])));
    else out.push(compileLine(line));
  }
  return out;
}
function compileLine(line) {
  if (typeof line === 'string') return fillText(line);
  const out = {};
  if (line.t != null) out.t = fillText(line.t);
  if (line.call) {
    out.call = line.call;
    out.t = '(Telefon çalıyor.)';
    out.w = contacts[line.call].n;
  }
  if ('who' in line) out.w = line.who;
  if (line.effects) out.fn = () => applyEffects(line.effects);
  if (line.choices) out.ch = line.choices.map(compileChoice);
  return out;
}

// Bir seçenek: { t, if?, effects?, then? } — "then" seçildikten sonra söylenecek satırlar.
function compileChoice(choice) {
  const out = { t: fillText(choice.t) };
  if (choice.if) out.if = () => check(choice.if);
  out.go = () => {
    if (choice.effects) applyEffects(choice.effects);
    return choice.then ? compileLines(choice.then) : undefined;
  };
  return out;
}

// ---------------- komutlar ("before" / "after" / "onStart") ----------------
//   "advance"                                   → hikâyede bir sonraki adıma geç
//   { skipSteps: 1 }                            → sonraki adım(lar)ı atla (genelde ardından "advance")
//   { effects: {...} }                          → etkileri uygula (para, eşya, işaret)
//   { setTime: { hour: 21.5, addDays: 0 } }     → saati ayarla (21.5 = 21:30)
//   { clearNpc: "kadir" }                       → karakteri normal yerine geri gönder
//   { placeNpc: "kadir", nearShop: "cinaralti", dx: 6, dz: 4 } → karakteri bir dükkânın yanına koy
//   { placeNpc: "tuna", nearShop: "kose", side: 2.5, out: .5 }  → kapıya göre: yanına ve kaldırıma doğru
//   { placeNpc: "riza", at: "pitchSide" }       → karakteri kodda adıyla tanımlı bir noktaya koy
//   { toast: ["başlık", "açıklama"] }           → ekranın üstünde bildirim göster
//   { wait: 400, then: [...] }                  → 400 milisaniye bekle, sonra bunları yap
//   { when: {...}, then: [...], else: [...] }   → koşula göre farklı komutlar
//   { action: "isim" }                          → kodda tanımlı özel bir olayı çalıştır
export function runCommands(list, actions) {
  for (const item of list) {
    if (item === 'advance') actions.advance();
    else if (item.when) runCommands(check(item.when) ? (item.then || []) : (item.else || []), actions);
    else if (item.skipSteps != null) storyState.st += item.skipSteps;
    else if (item.effects) applyEffects(item.effects);
    else if (item.setTime) {
      const day = Math.floor(clockMinutes / 1440) + (item.setTime.addDays || 0);
      setClockMinutes(day * 1440 + item.setTime.hour * 60);
      if (item.setTime.addDays) shiftDueDay(item.setTime.addDays);
    } else if (item.clearNpc) clearNpcOverride(item.clearNpc);
    else if (item.placeNpc) {
      const shop = item.at ? { nx: 0, nz: 1, ...actions.targets[item.at]() } : findShop(item.nearShop);
      // side/out: dükkânın kapısına göre (side = kapının yanı, out = kaldırıma doğru); dx/dz: haritaya göre
      const side = item.side || 0, out = item.out || 0;
      setNpcPosition(item.placeNpc, shop.x + (item.dx || 0) - shop.nz * side + shop.nx * out,
        shop.z + (item.dz || 0) + shop.nx * side + shop.nz * out);
    } else if (item.toast) toast(...item.toast);
    else if (item.wait != null) setTimeout(() => runCommands(item.then || [], actions), item.wait);
    else if (item.action) {
      if (actions[item.action]) actions[item.action]();
      else console.warn('[Kağıthane] Bilinmeyen olay:', item.action);
    } else console.warn('[Kağıthane] Bilinmeyen komut:', item);
  }
}

// ---------------- adımın hedefi ----------------
//   { shop: "jilet" }                  → bu dükkânın önü
//   { place: "belediye" }              → haritadaki özel bir yer
//   { nearestShopType: "benzin" }      → oyuncuya en yakın bu türdeki dükkân
//   "isim"                             → kodda tanımlı hedef (ör. hareket eden bir araç)
function makeTarget(spec, actions) {
  if (typeof spec === 'string') return actions.targets[spec];
  return () => actions.targetOf(spec);
}

// JSON'daki bir adımı oyunun adım biçimine çevirir. Tanımadığı alanlar (d, who, enter, r, multi...)
// olduğu gibi kalır; oyunun geri kalanı onları zaten tanıyor.
export function buildStep(step, actions) {
  const { speaker, lines, before, after, guard, goto, tgt, onStart, act, ...rest } = step;
  const out = { ...rest };
  if (goto) out.goto = makeTarget(goto, actions);
  if (tgt) out.tgt = makeTarget(tgt, actions);
  if (onStart) out.onStart = () => runCommands(onStart, actions);
  if (act) { out.act = (...args) => actions[act](...args); return out; }  // tamamen kodda olan adım
  out.act = () => {
    // guard: koşul tutmazsa başka bir konuşma yapılır ve adım ilerlemez
    if (guard && !check(guard.if)) { say(guard.speaker || speaker, compileLines(guard.lines)); return; }
    if (before) runCommands(before, actions);
    const end = after ? () => runCommands(after, actions) : null;
    if (lines) say(speaker, compileLines(lines), end);
    else if (end) end();
  };
  return out;
}

// Bir bölümü kurar: kartı (k, t, p), bölüm başında olanlar (onStart) ve adımları.
export function buildChapter(card, chapterData, actions) {
  const chapter = { ...card, steps: chapterData.steps.map(step => buildStep(step, actions)) };
  if (chapterData.onStart) chapter.on = () => runCommands(chapterData.onStart, actions);
  return chapter;
}
