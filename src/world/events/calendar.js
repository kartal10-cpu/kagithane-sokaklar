// Mahalle etkinlik takvimi: hangi gün hangi etkinlik var.
import { places } from '../cityBuild.js';
import { neighborhoodAt } from '../layout.js';
import { contacts, nameToId, phoneState, sendMsg } from '../../ui/phone.js';
import { dayNames, dayIndex, dayOfWeek, formatHour, hourOfDay } from '../../systems/calendar.js';
import { dutyPharmacy } from '../shopHours.js';
import { currentStep, pitch, market, wedding } from '../../game.js';

// ---------- etkinlik takvimi ----------
export const isBayram = d => ((d == null ? dayIndex() : d) % 10) === 2;

// Etkinliğin bulunduğu semtin adı ("Çağlayan · " gibi); yer henüz belli değilse boş
function eventPlaceName(e, edge) {
  let p = e.where();
  if ((!p || !isFinite(p.x) || !isFinite(p.z)) && edge) {
    p = { x: (edge.A.x + edge.B.x) / 2, z: (edge.A.z + edge.B.z) / 2 };
  }
  return p && isFinite(p.x) && isFinite(p.z) ? neighborhoodAt(p.x, p.z) + ' · ' : '';
}

export const eventDefs = [
  {
    id: 'pazar',
    n: 'Semt Pazarı',
    days: [2, 5],
    h: [8, 17],
    where: () => market.e && { x: (market.e.A.x + market.e.B.x) / 2, z: market.e.r.c },
    place: () => eventPlaceName(eventDefs[0]) + (market.e ? market.e.r.name : ''),
  },
  {
    id: 'dugun',
    n: 'Düğün (davul zurna)',
    days: [5, 6],
    h: [19, 23.5],
    where: () => wedding.e && { x: wedding.cx, z: wedding.cz },
    place: () => eventPlaceName(eventDefs[1], wedding.e) + (wedding.e ? wedding.e.r.name : ''),
  },
  {
    id: 'mac',
    n: 'Halı saha maçı',
    days: [0, 1, 2, 3, 4, 5, 6],
    h: [18, 23],
    wk: [10, 23],
    where: () => pitch.cx != null && { x: pitch.cx, z: pitch.cz },
    place: () => 'Gülbahçe Parkı',
  },
  {
    id: 'bayram',
    n: 'Bayram şenliği',
    bay: true,
    h: [8, 22],
    where: () => places.plaza && { x: places.plaza.x, z: places.plaza.z },
    place: () => 'Merkez Meydanı',
  },
];

export function isEventActive(ev, d, h) {
  d = d == null ? dayIndex() : d;
  h = h == null ? hourOfDay() : h;
  if (ev.bay) return isBayram(d) && h >= ev.h[0] && h < ev.h[1];
  if (!ev.days.includes(dayOfWeek(d))) return false;
  const H = (ev.wk && dayOfWeek(d) >= 5) ? ev.wk : ev.h;
  return h >= H[0] && h < H[1];
}

export function isEventToday(ev, d) {
  d = d == null ? dayIndex() : d;
  return ev.bay ? isBayram(d) : ev.days.includes(dayOfWeek(d));
}

export function eventHoursText(ev, d) {
  const H = (ev.wk && dayOfWeek(d == null ? dayIndex() : d) >= 5) ? ev.wk : ev.h;
  return formatHour(H[0]) + '–' + formatHour(H[1]);
}

contacts.muhtar = { n: 'Çağlayan Muhtarlığı', r: 'Mahalle duyuruları', c: '#6a4a2a' };
nameToId['Çağlayan Muhtarlığı'] = 'muhtar';

export function announceEvents() {
  const d = dayIndex();
  if (hourOfDay() < 7.5 || phoneState.sent['ev' + d]) return;
  phoneState.sent['ev' + d] = true;
  const L = eventDefs.filter(e => isEventToday(e, d) && e.id !== 'mac');
  let t = 'Günaydın komşular! Bugün ' + dayNames[dayOfWeek(d)] + '.';
  if (L.length) {
    t += ' ' + L.map(e => e.n + ': ' + e.place() + ' (' + eventHoursText(e, d) + ')').join(' · ') + '.';
  } else {
    t += ' Akşam Gülbahçe halı sahasında maç var, gelin tezahürat edin.';
  }
  const ne = dutyPharmacy() === 'sifa' ? 'Şifa Eczanesi' : 'Dere Eczanesi';
  t += ' Nöbetçi eczane: ' + ne + '.';
  sendMsg('muhtar', t);
}

// Hikâyedeki maç takvimi beklemez: adımda "pitchOn" varsa halı saha her saat açık
export const isStoryPitch = () => {
  const st = currentStep();
  return ! !(st && st.pitchOn);
};
export const isPitchOpen = () => isStoryPitch() || isEventActive(eventDefs[2]);
