// Takvim yardımcıları: gün, haftanın günü, saat.
import { clockMinutes } from '../core/state.js';

// ================= AŞAMA D: canlı şehir — rutinler, dükkân saatleri, hayvanlar, etkinlikler =================
export const DOWS=['Pazartesi','Salı','Çarşamba','Perşembe','Cuma','Cumartesi','Pazar'],DOW3=['Pzt','Sal','Çar','Per','Cum','Cmt','Paz'];
export const dayI=()=>Math.floor(clockMinutes/1440),dowI=d=>(((d==null?dayI():d)%7)+7)%7,hourF=()=>(clockMinutes%1440)/60;
export const hh2=h=>String(Math.floor(h)%24).padStart(2,'0')+':'+String(Math.round((h%1)*60)).padStart(2,'0');
