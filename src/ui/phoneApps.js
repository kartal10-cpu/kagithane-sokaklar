// Telefon uygulamaları: profil, işler, banka.
import { byId } from '../core/utils.js';
import { scene } from '../core/renderer.js';
import { bag, storyState, clockMinutes, money } from '../core/state.js';
import { storyFlags, addMoney, toast } from './dialogue.js';
import { findShop } from '../npc/npcs.js';
import { saveGame } from '../systems/save.js';
import { formatTime } from './pause.js';
import { phoneApps, phoneState, phoneElement, phoneHeader, renderPhone, sendMsg, setRenderPhone } from './phone.js';
import { setWaypoint } from './gps.js';
import { ownedVehicles } from '../vehicles/ownership.js';
import { dayNames, dayOfWeek } from '../systems/calendar.js';
import { bank, careerState, needs, skills } from '../player/stats.js';
import { skillNames, skillThresholds, skillLevel } from '../player/skills.js';
import { snack } from '../player/needs.js';
import { courierTick } from '../systems/careers.js';
import { propertyListings, autoPay } from '../systems/bank.js';

// ---------- telefon uygulamaları ----------
phoneApps.push(
  ['profile', 'Profil', '#2c6fbb', '☺'],
  ['jobs', 'İşler', '#d35400', '⚒'],
  ['bank', 'Banka', '#1f6f5a', '₺'],
  ['emlak', 'Emlak', '#7a5a3a', '⌂']
);

export function progressBar(p, col) {
  const i = phoneElement('i', 'pbarI');
  const e = phoneElement('em', '');
  e.style.width = Math.round(p * 100) + '%';
  e.style.background = col;
  i.append(e);
  return i;
}

export const renderPhoneBeforeApps = renderPhone;
setRenderPhone(function () {
  const v = phoneState.view;
  if (!['profile', 'jobs', 'bank', 'emlak'].includes(v)) {
    renderPhoneBeforeApps();
    return;
  }
  const B = byId('pBody');
  B.innerHTML = '';
  byId('pTime').textContent = formatTime(clockMinutes);
  if (v === 'profile') {
    B.append(phoneHeader('Profil'));
    const c = phoneElement('div', 'pcard hi');
    c.append(
      phoneElement('small', '', 'BARIŞ DEMİR'),
      phoneElement(
        'div',
        '',
        'İtibar: ' +
          (
            storyFlags.itibar >= 3
              ? 'Mahallenin sevgilisi'
              : storyFlags.itibar >= 2
                ? 'Sevilen biri'
              : storyFlags.itibar >= 1
                ? 'İyi biri'
              : storyFlags.itibar < 0
                ? 'Hakkında konuşuluyor'
              : 'Yeni dönmüş'
          )
      )
    );
    B.append(c);
    const n = phoneElement('div', 'pcard');
    n.append(
      phoneElement('small', '', 'TOKLUK · ' + Math.round(needs.hun)),
      progressBar(needs.hun / 100, '#e0a02a'),
      phoneElement('small', '', 'SU · ' + Math.round(needs.su)),
      progressBar(needs.su / 100, '#4aa8e0')
    );
    const sb = phoneElement('button', 'pbtn alt', 'Atıştır (Y)');
    sb.onclick = () => {
      snack();
      renderPhone();
    };
    n.append(sb);
    B.append(n);
    B.append(phoneElement('div', 'psec', 'YETENEKLER'));
    for (const k in skills) {
      const l = skillLevel(k);
      const lo = skillThresholds[l - 1], hi = skillThresholds[l] || skillThresholds[skillThresholds.length - 1] * 1.5;
      const r = phoneElement('div', 'pcard');
      r.append(
        phoneElement('b', '', skillNames[k] + ' · Seviye ' + l),
        progressBar(l >= 5 ? 1 : (skills[k] - lo) / (hi - lo), '#8fdc7a'),
        phoneElement(
          'small',
          '',
          {
            drive: 'Araç sürdükçe ve taksi, kurye işleriyle gelişir',
            stam: 'Koştukça gelişir',
            ikna: 'Pazarlık, satış ve okumayla gelişir',
            usta: 'Tamir işleri ve atölye vardiyasıyla gelişir',
          }[k]
        )
      );
      B.append(r);
    }
    B.append(phoneElement('div', 'psec', 'İSTATİSTİK'));
    const st = phoneState.stats;
    for (const [a, b] of [
      ['Toplam kazanç', '₺ ' + (st.earn || 0).toLocaleString('tr-TR')],
      ['Toplam harcama', '₺ ' + (st.spend || 0).toLocaleString('tr-TR')],
      ['Sevilen hayvan', st.pets || 0],
      ['Beslenen kedi', st.fed || 0],
      ['Taksi kazancı', '₺ ' + careerState.earn.taxi],
      ['Kurye kazancı', '₺ ' + careerState.earn.kurye],
    ]) B.append(phoneElement('div', 'prow', a + ': ' + b));
  } else if (v === 'jobs') {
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
    const hasTaxi = ownedVehicles.some(c => c.type === 'taxi');
    card(
      'Taksicilik',
      'Kendi taksinle yolcu taşı. Rahat ve hızlı yolculuk bahşiş getirir.',
      {
        t: careerState.taxi ? 'Vardiyayı bitir' : 'Vardiyaya başla',
        dis: !hasTaxi && !careerState.taxi,
        alt: careerState.taxi,
      },
      () => {
        careerState.taxi = !careerState.taxi;
        if (!careerState.taxi && careerState.fare) {
          if (careerState.fare.m) scene.remove(careerState.fare.m);
          careerState.fare = null;
          setWaypoint(null);
        }
        toast(
          careerState.taxi ? 'Taksi vardiyası başladı' : 'Vardiya bitti',
          careerState.taxi ? 'Taksine bin, çağrılar gelecek' : ''
        );
      },
      hasTaxi
        ? (
          careerState.fare
            ? (
              careerState.fare.st === 'pickup'
                ? 'Yolcu seni bekliyor'
                : 'Yolcu ' + careerState.fare.dname + "'na gidiyor"
            )
            : 'Kazanç: ₺ ' + careerState.earn.taxi
        )
        : 'Taksi gerekli · Kent Oto Galeri ₺ 9.000'
    );
    card(
      'Kuryelik',
      'Paketleri kapıya teslim et. Motorla %30 fazla kazanırsın.',
      { t: careerState.kurye ? 'Kuryeliği bırak' : 'Kurye ol', alt: careerState.kurye },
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
        : 'Kazanç: ₺ ' + careerState.earn.kurye
    );
    card(
      'Garsonluk',
      'Köşe Kafe, Lezzet Lokantası, Dem Kafe ve lokantalarda vardiya: içeri gir, sahibiyle konuş.',
      { t: 'Köşe Kafe\'yi işaretle' },
      () => {
        const s = findShop('kose');
        setWaypoint({ x: s.x, z: s.z });
      },
      'Kazanç: ₺ ' + careerState.earn.garson
    );
    card(
      'Tamircilik',
      'Kemal Usta\'da atölye vardiyası ve çekici işleri. Ustalık arttıkça yevmiye artar.',
      { t: 'Kemal Usta\'yı işaretle' },
      () => {
        const s = findShop('kemal');
        setWaypoint({ x: s.x, z: s.z });
      },
      'Kazanç: ₺ ' + careerState.earn.tamir
    );
    card(
      'Simitçilik',
      'Fırından simit tablası al, sokakta insanlara sat (tanesi ₺ 15).',
      { t: 'Taş Fırın\'ı işaretle' },
      () => {
        const s = findShop('tasfirin');
        setWaypoint({ x: s.x, z: s.z });
      },
      'Elinde: ' + (bag['Satılık simit'] || 0) + ' simit · Kazanç: ₺ ' + careerState.earn.simit
    );
  } else if (v === 'bank') {
    B.append(phoneHeader('Kent Bankası'));
    const c = phoneElement('div', 'pcard hi');
    c.append(
      phoneElement('small', '', 'HESAP BAKİYESİ'),
      phoneElement('div', 'pbig', '₺ ' + bank.acct.toLocaleString('tr-TR')),
      phoneElement('small', '', 'Cebinde: ₺ ' + money.toLocaleString('tr-TR') + ' · Haftalık faiz %1')
    );
    B.append(c);
    const row = phoneElement('div', 'prow');
    for (const [t, f] of [
      [
        'Yatır 500',
        () => {
          const v = Math.min(500, money);
          if (v > 0) {
            addMoney(-v);
            bank.acct += v;
          }
        },
      ],
      [
        'Tümünü yatır',
        () => {
          const v = money;
          if (v > 0) {
            addMoney(-v);
            bank.acct += v;
          }
        },
      ],
      [
        'Çek 500',
        () => {
          const v = Math.min(500, bank.acct);
          if (v > 0) {
            bank.acct -= v;
            addMoney(v);
          }
        },
      ],
    ]) {
      const b = phoneElement('button', 'pbtn alt', t);
      b.onclick = () => {
        f();
        saveGame();
        renderPhone();
      };
      row.append(b);
    }
    B.append(row);
    const l = phoneElement('div', 'pcard');
    l.append(
      phoneElement('b', '', 'Kredi'),
      phoneElement(
        'div',
        '',
        bank.loan > 0
          ? 'Kalan borç: ₺ ' + bank.loan.toLocaleString('tr-TR') + ' · haftalık faiz %5'
          : 'İhtiyaç kredisi: ₺ 5.000, haftalık %5 faiz. Toplam ₺ 2.000 kazanç geçmişi gerekir.'
      )
    );
    if (bank.loan > 0) {
      const b = phoneElement('button', 'pbtn', 'Borç öde (hesaptan)');
      b.onclick = () => {
        const v = Math.min(bank.loan, bank.acct);
        bank.acct -= v;
        bank.loan -= v;
        saveGame();
        renderPhone();
      };
      l.append(b);
    } else {
      const b = phoneElement('button', 'pbtn', 'Kredi çek');
      b.disabled = (phoneState.stats.earn || 0) < 2000;
      b.onclick = () => {
        bank.loan = 5000;
        bank.acct += 5000;
        sendMsg('banka', '₺ 5.000 kredi hesabına yatırıldı. Haftalık %5 faiz işler.');
        saveGame();
        renderPhone();
      };
      l.append(b);
    }
    B.append(l);
    B.append(phoneElement('div', 'psec', 'FATURALAR'));
    const ub = bank.bills.filter(b => !b.paid);
    if (!ub.length) {
      B.append(phoneElement('div', 'pempty', 'Ödenmemiş fatura yok. Faturalar her pazartesi gelir.'));
    }
    for (const b of ub) {
      const r = phoneElement('div', 'pcard' + (b.late ? ' warn' : ''));
      r.append(
        phoneElement('b', '', b.n + ' · ₺ ' + b.v),
        phoneElement('small', '', b.late ? 'Gecikmiş! (+%10)' : 'Son ödeme: ' + dayNames[dayOfWeek(b.due)])
      );
      const bt = phoneElement('button', 'pbtn', 'Öde');
      bt.disabled = bank.acct < b.v;
      bt.onclick = () => {
        bank.acct -= b.v;
        b.paid = true;
        saveGame();
        renderPhone();
      };
      r.append(bt);
      B.append(r);
    }
    const ap = phoneElement(
      'button',
      'pbtn' + (bank.auto ? '' : ' alt'),
      'Otomatik ödeme: ' + (bank.auto ? 'açık' : 'kapalı')
    );
    ap.onclick = () => {
      bank.auto = !bank.auto;
      if (bank.auto) autoPay();
      saveGame();
      renderPhone();
    };
    B.append(ap);
  } else if (v === 'emlak') {
    B.append(phoneHeader('Emlak'));
    B.append(
      phoneElement(
        'div',
        'pcard',
        'Mülk al, haftalık kira geliri her pazartesi banka hesabına yatsın. Ödeme banka hesabından yapılır.'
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
        b.disabled = bank.acct < p.p;
        b.onclick = () => {
          bank.acct -= p.p;
          bank.props.push(p.id);
          sendMsg('banka', p.n + ' tapusu adına geçti. Hayırlı olsun!');
          saveGame();
          renderPhone();
        };
        c.append(b);
      }
      B.append(c);
    }
    if (['zafer', 'yarim', 'kurtulus'].includes(storyState.ending)) {
      B.append(phoneElement('div', 'pcard hi', 'Demir Oto artık açık: haftalık ₺ 700 işletme geliri.'));
    }
  }
});
