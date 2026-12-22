// Telefondaki "Mahalle" uygulaması: etkinlik listesi.
import { byId } from '../../core/utils.js';
import { clockMinutes } from '../../core/state.js';
import { toast } from '../../ui/dialogue.js';
import { formatTime } from '../../ui/pause.js';
import {
  phoneApps,
  phoneState,
  phoneElement,
  phoneHeader,
  togglePhone,
  renderPhone,
  setRenderPhone,
} from '../../ui/phone.js';
import { setWaypoint } from '../../ui/gps.js';
import { dayNames, dayIndex, dayOfWeek } from '../../systems/calendar.js';
import { dutyPharmacy } from '../shopHours.js';
import { eventDefs, isEventActive, eventHoursText, isEventToday, isBayram } from './calendar.js';

// ---------- telefon: mahalle uygulaması ----------
phoneApps.push(['events', 'Mahalle', '#b0603a', '✿']);
export const renderPhoneBeforeEvents = renderPhone;
setRenderPhone(function () {
  if (phoneState.view !== 'events') {
    renderPhoneBeforeEvents();
    return;
  }
  const B = byId('pBody');
  B.innerHTML = '';
  byId('pTime').textContent = formatTime(clockMinutes);
  B.append(phoneHeader('Mahalle'));
  const d = dayIndex();
  const hd = phoneElement('div', 'pcard hi');
  hd.append(
    phoneElement('small', '', 'BUGÜN · ' + dayNames[dayOfWeek(d)].toUpperCase() + (isBayram(d) ? ' · BAYRAM' : '')),
    phoneElement(
      'div',
      '',
      'Nöbetçi eczane: ' + (dutyPharmacy() === 'sifa' ? 'Şifa Eczanesi (Şirintepe)' : 'Dere Eczanesi (İdare)')
    )
  );
  B.append(hd);
  for (let k = 0; k < 7; k++) {
    const dd = d + k;
    const L = eventDefs.filter(e => isEventToday(e, dd) && (k === 0 || e.id !== 'mac'));
    if (!L.length) continue;
    B.append(
      phoneElement('div', 'psec', k === 0 ? 'BUGÜN' : k === 1 ? 'YARIN' : dayNames[dayOfWeek(dd)].toUpperCase())
    );
    for (const e of L) {
      const c = phoneElement('div', 'pcard');
      const act = k === 0 && isEventActive(e, dd);
      c.append(
        phoneElement('b', '', e.n + (act ? ' · ŞU AN' : '')),
        phoneElement('div', '', e.place() + ' · ' + eventHoursText(e, dd))
      );
      if (k === 0) {
        const b = phoneElement('button', 'pbtn alt', 'İşaretle');
        b.onclick = () => {
          const w = e.where();
          if (w) {
            setWaypoint(w);
            togglePhone(false);
            toast('İşaret kondu', e.n);
          }
        };
        c.append(b);
      }
      B.append(c);
    }
  }
});
