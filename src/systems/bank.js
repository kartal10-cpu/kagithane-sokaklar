// Emlak: alınan mülklerin haftalık kirası (telefondaki banka Kartal'ın isteğiyle kalktı).
import { contacts, nameToId, sendMsg } from '../ui/phone.js';
import { dayIndex, dayOfWeek, hourOfDay } from './calendar.js';
import { addMoney } from '../ui/dialogue.js';
import { bank } from '../player/stats.js';

// ---------- emlak ----------
contacts.banka = { n: 'Emlakçı', r: 'Kira işleri', c: '#1f6f5a' };
nameToId['Emlakçı'] = 'banka';
export const propertyListings = [
  { id: 'd1', n: 'Çağlayan 1+1 daire', p: 30000, inc: 600 },
  { id: 's1', n: 'Nurtepe dükkân', p: 22000, inc: 450 },
  { id: 'd2', n: 'Yeşilce 2+1 daire', p: 60000, inc: 1300 },
  { id: 'w1', n: 'Sanayi depo', p: 40000, inc: 900 },
];

// Pazartesi sabahı kiralar cebe girer.
export function weeklyTick() {
  const week = Math.floor(dayIndex() / 7);
  if (dayOfWeek() !== 0 || hourOfDay() < 8 || bank.week >= week) return;
  bank.week = week;
  const rent = bank.props.reduce((sum, id) => sum + (propertyListings.find(p => p.id === id) || { inc: 0 }).inc, 0);
  if (!rent) return;
  addMoney(rent);
  sendMsg('banka', 'Kira geldi: +₺ ' + rent.toLocaleString('tr-TR'));
}
