// Telefon uygulamaları: işler, emlak.
import { byId } from '../core/utils.js';
import { bag, clockMinutes, money } from '../core/state.js';
import { addMoney } from './dialogue.js';
import { findShop } from '../npc/npcs.js';
import { saveGame } from '../systems/save.js';
import { formatTime } from './pause.js';
import { phoneApps, phoneState, phoneElement, phoneHeader, renderPhone, sendMsg, setRenderPhone } from './phone.js';
import { setWaypoint } from './gps.js';
import { bank, careerState } from '../player/stats.js';
import { COURIER_LIMIT, courierTick } from '../systems/careers.js';
import { dailyCount } from '../systems/jobs.js';
import { TAG_LIMIT, tag, tagLeft, toggleTag } from '../game.js';
import { propertyListings } from '../systems/bank.js';

// ---------- telefon uygulamaları ----------
phoneApps.push(
  ['jobs', 'İşler', '#d35400', '⚒'],
  ['emlak', 'Emlak', '#7a5a3a', '⌂']
);

export const renderPhoneBeforeApps = renderPhone;
setRenderPhone(function () {
  const v = phoneState.view;
  if (!['jobs', 'emlak'].includes(v)) {
    renderPhoneBeforeApps();
    return;
  }
  const B = byId('pBody');
  B.innerHTML = '';
  byId('pTime').textContent = formatTime(clockMinutes);
  if (v === 'jobs') {
    B.append(phoneHeader('İşler'));
    const card = (title, desc, btn, act, extra) => {
      const c = phoneElement('div', 'pcard');
      c.append(phoneElement('b', '', title), phoneElement('div', '', desc));
      if (extra) c.append(phoneElement('small', '', extra));
      if (btn) {
        const b = phoneElement('button', 'pbtn' + (btn.alt ? ' alt' : ''), btn.t);
        b.disabled = ! !btn.dis;
        b.onclick = () => {
          act();
          renderPhone();
        };
        c.append(b);
      }
      B.append(c);
    };
    B.append(phoneElement('div', 'pcard hi', 'Haritada ! olan dükkânlara gir, "İş" yazanı seç. İşler her sabah yenilenir.'));
    const riding = tag.ride && tag.ride.riding;
    card(
      'Tag',
      'Motorunla yolcu taşı. Çabuk götürürsen bahşiş var.',
      {
        t: riding ? 'Yolcu arkanda' : tag.on ? 'Tag\'i kapat' : tagLeft() ? 'Müşteri bul' : 'Yarın sabah yine',
        alt: tag.on, dis: riding || !tag.on && !tagLeft(),
      },
      toggleTag,
      `Bugün ${tagLeft()} / ${TAG_LIMIT} kişi kaldı · Kazanç: ₺ ` + (careerState.earn.tag || 0)
    );
    const couriers = COURIER_LIMIT - dailyCount('kurye');
    card(
      'Kuryelik',
      'Paketleri kapıya teslim et. Motorla %30 fazla kazanırsın.',
      {
        t: careerState.kurye ? 'Kuryeliği bırak' : couriers ? 'Kurye ol' : 'Yarın sabah yine',
        alt: careerState.kurye, dis: !careerState.kurye && !couriers,
      },
      () => {
        careerState.kurye = !careerState.kurye;
        if (careerState.kurye) {
          courierTick();
        } else {
          careerState.kjob = null;
          setWaypoint(null);
        }
      },
      careerState.kjob
        ? `Şu an: ${careerState.kjob.item} → ${careerState.kjob.to.name} · ₺ ${careerState.kjob.pay}`
        : `Bugün ${couriers} paket kaldı · Kazanç: ₺ ` + careerState.earn.kurye
    );
    card(
      'Garsonluk',
      'Kahvehanelerde ve çay ocaklarında vardiya: içeri gir, sahibiyle konuş.',
      { t: 'Derya\'nın Çay Ocağı\'nı işaretle' },
      () => {
        const s = findShop('derya');
        setWaypoint({ x: s.x, z: s.z });
      },
      'Kazanç: ₺ ' + careerState.earn.garson
    );
    card(
      'Tamircilik',
      'Rıfat Usta\'da atölye vardiyası ve çekici işleri. Ustalık arttıkça yevmiye artar.',
      { t: 'Rıfat Usta\'yı işaretle' },
      () => {
        const s = findShop('rifat');
        setWaypoint({ x: s.x, z: s.z });
      },
      'Kazanç: ₺ ' + careerState.earn.tamir
    );
    card(
      'Simitçilik',
      'Bakkaldan simit tablası al, sokakta insanlara sat (tanesi ₺ 15).',
      { t: 'Dere Bakkal\'ı işaretle' },
      () => {
        const s = findShop('derebakkal');
        setWaypoint({ x: s.x, z: s.z });
      },
      'Elinde: ' + (bag['Satılık simit'] || 0) + ' simit · Kazanç: ₺ ' + careerState.earn.simit
    );
  } else if (v === 'emlak') {
    B.append(phoneHeader('Emlak'));
    B.append(
      phoneElement(
        'div',
        'pcard',
        'Mülk al, kirası her pazartesi cebine gelsin.'
      )
    );
    for (const p of propertyListings) {
      const own = bank.props.includes(p.id);
      const c = phoneElement('div', 'pcard' + (own ? ' hi' : ''));
      c.append(
        phoneElement('b', '', p.n),
        phoneElement(
          'div',
          '',
          own
            ? 'Senin · haftalık kira +₺ ' + p.inc.toLocaleString('tr-TR')
            : '₺ ' + p.p.toLocaleString('tr-TR') + ' · haftalık kira geliri ₺ ' + p.inc.toLocaleString('tr-TR')
        )
      );
      if (!own) {
        const b = phoneElement('button', 'pbtn', 'Satın al');
        b.disabled = money < p.p;
        b.onclick = () => {
          addMoney(-p.p);
          bank.props.push(p.id);
          sendMsg('banka', p.n + ' tapusu adına geçti. Hayırlı olsun!');
          saveGame();
          renderPhone();
        };
        c.append(b);
      }
      B.append(c);
    }
  }
});
