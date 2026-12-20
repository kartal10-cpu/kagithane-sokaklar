// Mahalle etkinlik takvimi: hangi gün hangi etkinlik var.
import { PL } from '../cityBuild.js';
import { CONTACTS, NAME2ID, PH, sendMsg } from '../../ui/phone.js';
import { dayNames, dayIndex, dayOfWeek, formatHour, hourOfDay } from '../../systems/calendar.js';
import { nobetci } from '../shopHours.js';
import { HS, MK, WED } from '../../game.js';

// ---------- etkinlik takvimi ----------
export const isBayram=(d)=>((d==null?dayIndex():d)%10)===2;
export const EVDEF=[{id:'pazar',n:'Semt Pazarı',days:[2,5],h:[8,17],where:()=>MK.e&&{x:(MK.e.A.x+MK.e.B.x)/2,z:MK.e.r.c},place:()=>'Kuyulu · '+(MK.e?MK.e.r.name:'')},
 {id:'dugun',n:'Düğün (davul zurna)',days:[5,6],h:[19,23.5],where:()=>WED.e&&{x:WED.cx,z:WED.cz},place:()=>'Ihlamurlu · '+(WED.e?WED.e.r.name:'')},
 {id:'mac',n:'Halı saha maçı',days:[0,1,2,3,4,5,6],h:[18,23],wk:[10,23],where:()=>HS.cx!=null&&{x:HS.cx,z:HS.cz},place:()=>'Gülbahçe Parkı'},
 {id:'bayram',n:'Bayram şenliği',bay:true,h:[8,22],where:()=>PL.plaza&&{x:PL.plaza.x,z:PL.plaza.z},place:()=>'Çarşı Meydanı'}];
export function evActive(ev,d,h){d=d==null?dayIndex():d;h=h==null?hourOfDay():h;if(ev.bay)return isBayram(d)&&h>=ev.h[0]&&h<ev.h[1];if(!ev.days.includes(dayOfWeek(d)))return false;const H=(ev.wk&&dayOfWeek(d)>=5)?ev.wk:ev.h;return h>=H[0]&&h<H[1];}
export function evToday(ev,d){d=d==null?dayIndex():d;return ev.bay?isBayram(d):ev.days.includes(dayOfWeek(d));}
export function evHours(ev,d){const H=(ev.wk&&dayOfWeek(d==null?dayIndex():d)>=5)?ev.wk:ev.h;return formatHour(H[0])+'–'+formatHour(H[1]);}
CONTACTS.muhtar={n:'Kuyulu Muhtarlığı',r:'Mahalle duyuruları',c:'#6a4a2a'};NAME2ID['Kuyulu Muhtarlığı']='muhtar';
export function announce(){const d=dayIndex();if(hourOfDay()<7.5||PH.sent['ev'+d])return;PH.sent['ev'+d]=true;const L=EVDEF.filter(e=>evToday(e,d)&&e.id!=='mac');let t='Günaydın komşular! Bugün '+dayNames[dayOfWeek(d)]+'.';if(L.length)t+=' '+L.map(e=>e.n+': '+e.place()+' ('+evHours(e,d)+')').join(' · ')+'.';else t+=' Akşam Gülbahçe halı sahasında maç var, gelin tezahürat edin.';const ne=nobetci()==='sifa'?'Şifa Eczanesi':'Dere Eczanesi';t+=' Nöbetçi eczane: '+ne+'.';sendMsg('muhtar',t);}
