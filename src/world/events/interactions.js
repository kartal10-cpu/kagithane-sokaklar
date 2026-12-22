// Etkinliklerde ve yayalarla etkileşim (E tuşu).
import { randomPick } from '../../core/utils.js';
import { bag, player, money } from '../../core/state.js';
import { storyFlags, addItem, addMoney, say, toast } from '../../ui/dialogue.js';
import { phoneState, sendMsg } from '../../ui/phone.js';
import { dayIndex } from '../../systems/calendar.js';
import { isBayram } from './calendar.js';
import { findNearbyStall, stallTalk } from './market.js';
import { isNearCouple, isNearHalay } from './wedding.js';
import { simitTalk } from '../../game.js';

// ---------- etkinlik ve yaya etkileşimleri ----------
export function eventPrompt() {
  const s = findNearbyStall();
  if (s) return '<kbd>E</kbd>Tezgâh: ' + s.items.map(i => i[0]).join(' · ');
  if (isNearCouple()) return '<kbd>E</kbd>Geline takı tak (₺ 200)';
  if (isNearHalay()) return player.danceT > 0 ? 'Halay çekiyorsun…' : '<kbd>E</kbd>Halaya katıl';
  return '';
}

export function eventInteract() {
  const s = findNearbyStall();
  if (s) {
    stallTalk(s);
    return true;
  }
  if (isNearCouple()) {
    if (money < 200) {
      toast('Paran yetmiyor', 'Takı için ₺ 200 lazım');
      return true;
    }
    const k = 'taki' + dayIndex();
    if (phoneState.sent[k]) {
      say('Damadın babası', ['Sağ ol evladım, zaten taktın. Otur, yemeğini ye!']);
      return true;
    }
    addMoney(-200);
    phoneState.sent[k] = true;
    storyFlags.itibar++;
    say(
      'Damadın babası',
      ['Allah razı olsun evladım! Lale Apartmanı\'ndan Burak, değil mi? Pilavdan almadan gitme, gücenirim.']
    );
    setTimeout(
      () => sendMsg('gulsum', 'Evladım düğünde takı takmışsın, bütün apartmana anlattım. Aferin sana, gözlerim doldu.'),
      4000
    );
    return true;
  }
  if (isNearHalay() && !(player.danceT > 0)) {
    player.danceT = 11;
    const k = 'halay' + dayIndex();
    if (!phoneState.sent[k]) {
      phoneState.sent[k] = true;
      storyFlags.itibar++;
      toast('Halay başı mendili sallıyor!', 'Mahalle seni sevdi · itibar arttı');
    } else {
      toast('Halaya katıldın', 'Davul zurna coştu');
    }
    return true;
  }
  return false;
}

export function pedTalk(p) {
  if (simitTalk(p)) return;
  const bay = isBayram();
  if (bay && p.name === 'Çocuk') {
    const ch = [
      {
        t: 'Bayram şekeri ver',
        if: () => bag['Bayram şekeri'] > 0,
        go: () => {
          addItem('Bayram şekeri', -1);
          phoneState.stats.candy = (phoneState.stats.candy || 0) + 1;
          if (phoneState.stats.candy === 5) {
            storyFlags.itibar++;
            toast('Çocukların gözdesi', 'İtibarın arttı');
          }
          return ['Teşekkürler abiii! Allah razı olsun!'];
        },
      },
      { t: 'İyi bayramlar!', go: () => ['Size de abi! Şekeriniz yok mu?'] },
    ];
    say(
      'Çocuk',
      [{ t: randomPick(['İyi bayramlar abi! Şeker var mı?', 'Bayramınız mübarek olsun, el öpebilir miyiz?']), ch }]
    );
    return;
  }
  if (bay && (p.name === 'Amca' || p.name === 'Teyze') && !(phoneState.sent['harc' + dayIndex()] >= 3)) {
    phoneState.sent['harc' + dayIndex()] = (phoneState.sent['harc' + dayIndex()] || 0) + 1;
    say(p.name, [
      'Bayramın mübarek olsun evladım! El öptün, al bakalım harçlığın. Çocuk sayılırsın daha!',
      { t: '', fn: () => addMoney(20) },
    ]);
    return;
  }
  say(p.name, p.lines);
}

// Başka dosyalardan değiştirilebilmesi için (import edilen değişkene doğrudan atama yapılamaz):
export function setEventPrompt(value) { return (eventPrompt = value); }
export function setEventInteract(value) { return (eventInteract = value); }
