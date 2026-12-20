// Telefondaki "Mahalle" uygulaması: etkinlik listesi.
import { byId } from '../../core/utils.js';
import { clockMinutes } from '../../core/state.js';
import { toast } from '../../ui/dialogue.js';
import { fmtT } from '../../ui/pause.js';
import { APPS, PH, phEl, phHead, phone, renderPhone, setRenderPhone } from '../../ui/phone.js';
import { setWP } from '../../ui/gps.js';
import { dayNames, dayIndex, dayOfWeek } from '../../systems/calendar.js';
import { nobetci } from '../shopHours.js';
import { EVDEF, evActive, evHours, evToday, isBayram } from './calendar.js';

// ---------- telefon: mahalle uygulaması ----------
APPS.push(['events','Mahalle','#b0603a','✿']);
export const _rpE=renderPhone;setRenderPhone(function(){if(PH.view!=='events'){_rpE();return;}const B=byId('pBody');B.innerHTML='';byId('pTime').textContent=fmtT(clockMinutes);B.append(phHead('Mahalle'));const d=dayIndex();
 const hd=phEl('div','pcard hi');hd.append(phEl('small','','BUGÜN · '+dayNames[dayOfWeek(d)].toUpperCase()+(isBayram(d)?' · BAYRAM':'')),phEl('div','','Nöbetçi eczane: '+(nobetci()==='sifa'?'Şifa Eczanesi (Çarşı)':'Dere Eczanesi (Dereboyu)')));B.append(hd);
 for(let k=0;k<7;k++){const dd=d+k;const L=EVDEF.filter(e=>evToday(e,dd)&&(k===0||e.id!=='mac'));if(!L.length)continue;B.append(phEl('div','psec',k===0?'BUGÜN':k===1?'YARIN':dayNames[dayOfWeek(dd)].toUpperCase()));
  for(const e of L){const c=phEl('div','pcard');const act=k===0&&evActive(e,dd);c.append(phEl('b','',e.n+(act?' · ŞU AN':'')),phEl('div','',e.place()+' · '+evHours(e,dd)));if(k===0){const b=phEl('button','pbtn alt','İşaretle');b.onclick=()=>{const w=e.where();if(w){setWP(w);phone(false);toast('İşaret kondu',e.n);}};c.append(b);}B.append(c);}}});
