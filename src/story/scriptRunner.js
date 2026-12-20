// Hikâye motoru: data/story/ altındaki JSON dosyalarını okuyup oyunun konuşma sistemine (say) çevirir.
// JSON sadece veri tutar; "parası yetiyor mu", "itibar +1", "çantaya ekmek koy" gibi şeyler
// burada küçük kurallarla koda dönüşür. JSON biçiminin açıklaması: data/story/README.md
import { money } from '../core/state.js';
import { storyFlags, addItem, addMoney, say, toast } from '../ui/dialogue.js';
import { clearNpcOverride, setNpcPosition, findShop } from '../npc/npcs.js';

// "effects": oyuncuya olan etkiler. Yazıldıkları sırayla uygulanır.
//   money: 60 / -50        → para ekle / düş
//   flags: { itibar: 1 }   → sayıysa ekle, değilse (true/false/yazı) olduğu gibi ata
//   item: "Ekmek"          → çantaya ekle
function applyEffects(effects) {
  for (const [key, value] of Object.entries(effects)) {
    if (key === 'money') addMoney(value);
    else if (key === 'item') addItem(value);
    else if (key === 'flags') {
      for (const [flag, change] of Object.entries(value)) {
        if (typeof change === 'number') storyFlags[flag] = (storyFlags[flag] || 0) + change;
        else storyFlags[flag] = change;
      }
    } else console.warn('[Kağıthane] Bilinmeyen etki:', key);
  }
}

// "if": bir seçeneğin seçilebilmesi için koşul. Şimdilik: { money: 50 } → en az 50 lira.
function makeCondition(cond) {
  return () => {
    if (cond.money != null && money < cond.money) return false;
    return true;
  };
}

// Tek bir konuşma satırını oyunun anladığı biçime çevirir.
//   "yazı"                        → konuşmayı başlatan kişi söyler
//   { who: "Elif", t: "yazı" }    → başka biri söyler ("who": "" → konuşmayı başlatan kişi)
//   { t, effects }                → satır görünürken etkiler uygulanır
//   { t, choices: [...] }         → oyuncuya seçenek sunulur
function compileLine(line) {
  if (typeof line === 'string') return line;
  const out = { t: line.t };
  if ('who' in line) out.w = line.who;
  if (line.effects) out.fn = () => applyEffects(line.effects);
  if (line.choices) out.ch = line.choices.map(compileChoice);
  return out;
}

// Bir seçenek: { t, if?, effects?, then? } — "then" seçildikten sonra söylenecek satırlar.
function compileChoice(choice) {
  const out = { t: choice.t };
  if (choice.if) out.if = makeCondition(choice.if);
  out.go = () => {
    if (choice.effects) applyEffects(choice.effects);
    return choice.then ? choice.then.map(compileLine) : undefined;
  };
  return out;
}

// "after": konuşma bitince yapılacaklar, sırayla.
//   "advance"                                   → hikâyede bir sonraki adıma geç
//   { clearNpc: "kadir" }                       → karakteri normal yerine geri gönder
//   { placeNpc: "kadir", nearShop: "cinaralti", dx: 6, dz: 4 } → karakteri bir dükkânın yanına koy
//   { toast: ["başlık", "açıklama"] }           → ekranın üstünde bildirim göster
//   { wait: 400, then: [...] }                  → 400 milisaniye bekle, sonra bunları yap
//   { action: "isim" }                          → kodda tanımlı özel bir olayı çalıştır
function runAfter(list, actions) {
  for (const item of list) {
    if (item === 'advance') actions.advance();
    else if (item.clearNpc) clearNpcOverride(item.clearNpc);
    else if (item.placeNpc) {
      const shop = findShop(item.nearShop);
      setNpcPosition(item.placeNpc, shop.x + (item.dx || 0), shop.z + (item.dz || 0));
    } else if (item.toast) toast(...item.toast);
    else if (item.wait != null) setTimeout(() => runAfter(item.then || [], actions), item.wait);
    else if (item.action) {
      if (actions[item.action]) actions[item.action]();
      else console.warn('[Kağıthane] Bilinmeyen olay:', item.action);
    } else console.warn('[Kağıthane] Bilinmeyen "after" komutu:', item);
  }
}

// JSON'daki bir adımı oyunun adım biçimine çevirir. "speaker", "lines" ve "after" dışındaki
// bütün alanlar (d, who, enter, ...) olduğu gibi kalır.
export function buildStep(step, actions) {
  const { speaker, lines, after, ...rest } = step;
  if (!lines) return rest;
  return {
    ...rest,
    act: () => say(speaker, lines.map(compileLine), after ? () => runAfter(after, actions) : null),
  };
}

// Bir bölümü kurar: kartı (k, t, p) ve adımları.
export function buildChapter(card, chapterData, actions) {
  return { ...card, steps: chapterData.steps.map(step => buildStep(step, actions)) };
}
