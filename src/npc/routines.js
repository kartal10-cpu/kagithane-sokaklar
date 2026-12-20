// Yayaların günlük rutinleri: nereye gider, nerede oturur.
import { C, pk, rnd, rr } from '../core/utils.js';
import { EDGES, SW, dOf } from '../world/layout.js';
import { BENCHES } from '../world/cityBuild.js';
import { person } from '../world/models.js';
import { P, PEDS } from '../core/state.js';
import { LINES, edgePos, randomEdgeNear } from './population.js';
import { Q } from '../systems/settings.js';
import { rrB } from '../core/periodic.js';
import { WX } from '../world/weather.js';
import { dowI, hourF } from '../systems/calendar.js';
import { isBayram } from '../game.js';

// ---------- yaya rutinleri ----------
export const DISTF=(d,h)=>{const night=h<6||h>=22;return {carsi:1.3,plaza:1.35,kuyulu:1,ihlamur:1,dere:1,sanayi:night?.12:h>=8&&h<19?.9:.35,site:night?.4:.85,bahce:.6,park:night?.15:1.1}[d]||1;};
export function pedTarget(){const h=hourF();const base=h<5?4:h<7?10:h<9.5?30:h<12?24:h<14?30:h<17?26:h<21?36:h<23?18:9;return base*DISTF(dOf(P.x,P.z),h)*(isBayram()?1.25:1)*(WX.popK||1);}
export function pedEdge(){const h=hourF();for(let k=0;k<6;k++){const e=randomEdgeNear(P.x,P.z,20,170);if(!e)continue;const f=DISTF(dOf((e.A.x+e.B.x)/2,(e.A.z+e.B.z)/2),h);if(rnd()<f/1.35)return e;}return null;}
export const LN={kid:[["Abi top oynayalım mı? Sen kalede dur!"],["Okul bitti, yaşasın!"],["Abi kedimi gördün mü? Sarı, kuyruğu kalın."]],worker:[["Usta beni bekliyor, kaçtım."],["Sanayide iş çok, para az."],["Akşama kadar yağa bulandık, eve gidince yıkanacağım."]],shop:[["Pazardan geliyorum, domates yine pahalı."],["Market indirim yapmış, koştum."],["Kızıma ayakkabı alacağım, Çarşı'da bir yer varmış."]],office:[["Toplantıya geç kalıyorum!"],["Yenikent'te kira iki katına çıktı, inanılır gibi değil."]],young:[["Akşam halı saha var, gelirsin di mi?"],["Kanka bu şehirde her şey pahalı."],["Konsere gidiyoruz, meydanda."]],
 bayram:[["Bayramın mübarek olsun evladım!"],["İyi bayramlar! Şekerimiz bitti, eve dönüyoruz."],["Bayram bayram olsun, küslük olmasın."]],kidB:[["İyi bayramlar abi! Şeker var mı?"],["Bayramınız kutlu olsun! Harçlık topluyoruz."]]};
export function spawnPedD(){if(PEDS.length>=pedTarget()*Q.pop)return;const e=pedEdge();if(!e)return;const h=hourF(),d=dOf((e.A.x+e.B.x)/2,(e.A.z+e.B.z)/2),wk=dowI()<5,bay=isBayram();const r=rnd();let kind='norm';
 if(((h>=7&&h<8.7)||(h>=14.7&&h<16.6))&&wk&&r<.35)kind='kid';else if(bay&&r<.3)kind='kidB';else if(d==='sanayi'&&h>=7&&h<19&&r<.6)kind='worker';else if((d==='carsi'||d==='plaza')&&h>=9&&h<20&&r<.4)kind='shop';else if(d==='site'&&h>=8&&h<19&&r<.45)kind='office';else if(h>=18&&r<.3)kind='young';
 const o=rnd();let look={},name=pk(['Komşu','Abi','Abla','Delikanlı']),lines=pk(LINES);
 if(kind==='kid'||kind==='kidB'){look={scale:.72,shirt:kind==='kid'?'#2b3a6a':pk(['#c0392b','#2c6fbb','#e0a02a','#7a3fa0']),pants:'#2a2a3a'};name='Çocuk';lines=pk(kind==='kid'?LN.kid:LN.kidB);}
 else if(kind==='worker'){look={shirt:'#2f4f7a',pants:'#2f4f7a',cap:pk(['#2f4f7a','#555',null])||undefined};name='İşçi';lines=pk(LN.worker);}
 else if(kind==='office'){look={shirt:'#f2f2f0',jacket:pk(['#2a2a2a','#2b3a52','#4a4a4a']),pants:'#2a2a2a'};name=pk(['Plazacı','Memur','Abla']);lines=pk(LN.office);}
 else if(kind==='young'){look={shirt:pk(['#c0392b','#1f1f1f','#3d7a5a','#7a3fa0','#e0a02a'])};name=pk(['Delikanlı','Genç','Kız']);lines=pk(LN.young);}
 else if(o<.25){look={scarf:pk(['#8a3a4a','#4a5a8a','#6a6a3a','#2f2f2f','#7a5a3a'])};name='Teyze';}else if(o<.36){look={hairc:'#cccccc',cap:'#333',mustache:true,jacket:pk(['#4a3f33','#3a3a3a'])};name='Amca';}
 if(kind==='shop'){name=pk(['Abla','Teyze','Abi']);lines=pk(LN.shop);}if(bay&&kind!=='kidB'&&rnd()<.5)lines=pk(LN.bayram);
 const m=person(look);const u=m.userData;
 if(kind==='kid'||kind==='kidB'){const bp=new THREE.Mesh(new THREE.BoxGeometry(.42,.48,.18),new THREE.MeshStandardMaterial({color:C(pk(['#c0392b','#2c6fbb','#e0a02a','#2f8a4c'])),roughness:.8}));bp.position.set(0,1.3,-.27);m.add(bp);}
 if(kind==='shop'||(kind==='norm'&&rnd()<.15)){const bag=new THREE.Mesh(new THREE.BoxGeometry(.28,.32,.14),new THREE.MeshStandardMaterial({color:C(pk(['#f4f1ea','#e8d8b0','#c0392b','#2c6fbb'])),roughness:.9}));bag.position.set(0,-.8,0);u.armR.add(bag);}
 PEDS.push({m,e,s:rnd()*e.len,dir:rnd()<.5?1:-1,side:rnd()<.5?1:-1,v:rr(1.1,1.6)*(kind==='kid'?1.2:1),t:rnd()*9,lines,name,pause:0,kind});}
// bankta oturanlar ve sohbet grupları
export function seatPerson(m){const u=m.userData;u.legL.rotation.x=u.legR.rotation.x=-1.5;if(u.kneeL)u.kneeL.rotation.x=u.kneeR.rotation.x=1.5;u.armL.rotation.x=u.armR.rotation.x=-.4;}
export function extrasTick(){const h=hourF();if(h<8||h>21.5||WX.rain>.4)return;let sit=PEDS.filter(a=>a.sit).length;if(sit<5){const cand=BENCHES.filter(b=>{const d=Math.hypot(b[0]-P.x,b[1]-P.z);return d>18&&d<90&&!PEDS.some(a=>a.sit&&Math.hypot(a.m.position.x-b[0],a.m.position.z-b[1])<1.5);});if(cand.length){const b=pk(cand);const old=rnd()<.5;const m=person(old?{hairc:'#cccccc',cap:'#333',mustache:true}:{scarf:pk(['#8a3a4a','#4a5a8a','#6a6a3a'])});seatPerson(m);m.position.set(b[0]-Math.sin(b[2])*.15,.05,b[1]-Math.cos(b[2])*.15);m.rotation.y=b[2]+Math.PI;PEDS.push({m,e:EDGES[0],s:0,dir:1,side:1,v:0,t:0,lines:pk([["Otur evladım, şu güzel havaya bak."],["Gençliğimde bu park tarlaydı, inanır mısın?"],["Torunumu bekliyorum, okuldan çıkacak."]]),name:old?'Amca':'Teyze',pause:1e9,stay:true,sit:true});}}
 const grp=PEDS.filter(a=>a.grp).length;if(grp<6&&h>=16&&['kuyulu','ihlamur','dere','carsi'].includes(dOf(P.x,P.z))&&rnd()<.4){const e=randomEdgeNear(P.x,P.z,30,100,e=>!e.r.main);if(e){const s=rrB(10,e.len-10),side=rnd()<.5?1:-1;const c=edgePos(e,s,1,side*(e.r.w/2+SW*.5));const n=2+Math.floor(rnd()*2);const gid=rnd();for(let i=0;i<n;i++){const a=i/n*Math.PI*2;const m=person(rnd()<.4?{scarf:pk(['#8a3a4a','#4a5a8a'])}:{});m.position.set(c.x+Math.sin(a)*.75,.16,c.z+Math.cos(a)*.75);m.rotation.y=a+Math.PI;PEDS.push({m,e,s,dir:1,side,v:0,t:rnd()*6,lines:pk([["Biz de konuşuyorduk, Ferhat İnşaat yine ölçü almaya gelmiş."],["Akşam yemeğine gelin bize, dolma yaptım."],["Bu mahallede herkes birbirini tanır evladım."]]),name:pk(['Komşu','Teyze','Abi']),pause:1e9,stay:true,grp:gid});}}}}
