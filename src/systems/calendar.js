// Takvim yardımcıları: gün, haftanın günü, saat.
import { clockMinutes } from '../core/state.js';

// ================= AŞAMA D: canlı şehir — rutinler, dükkân saatleri, hayvanlar, etkinlikler =================
export const dayNames=['Pazartesi','Salı','Çarşamba','Perşembe','Cuma','Cumartesi','Pazar'],dayNamesShort=['Pzt','Sal','Çar','Per','Cum','Cmt','Paz'];
export const dayIndex=()=>Math.floor(clockMinutes/1440),dayOfWeek=d=>(((d==null?dayIndex():d)%7)+7)%7,hourOfDay=()=>(clockMinutes%1440)/60;
export const formatHour=h=>String(Math.floor(h)%24).padStart(2,'0')+':'+String(Math.round((h%1)*60)).padStart(2,'0');
