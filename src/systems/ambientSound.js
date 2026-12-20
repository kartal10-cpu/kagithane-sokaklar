// Ortam sesleri (kuş, trafik, adım sesleri), korna ve telefondaki hava durumu ekranı.
import { byId, random } from '../core/utils.js';
import { isTouch } from '../core/renderer.js';
import { MZ, RX, dOf } from '../world/layout.js';
import { PL } from '../world/cityBuild.js';
import { aiCars, player, pedestrians, clockMinutes } from '../core/state.js';
import { joystick, keysDown, runToggle } from '../core/input.js';
import { SET, saveSet } from './settings.js';
import { fmtT, paused } from '../ui/pause.js';
import { APPS, PH, phEl, phHead, renderPhone, setRenderPhone } from '../ui/phone.js';
import { randomRange } from '../core/periodic.js';
import { AC, AMBF, SFX, SN } from './audio.js';
import { MUS, STATIONS, radioSt, setRadioSt, showRadio } from './radio.js';
import { WX, WXS, ambT, buildPrecip, lastCar, lastInside, lastStepPh, prevV, setAmbT, setLastCar, setLastInside, setLastStepPh, setPrevV } from '../world/weather.js';

// ---- ortam sesleri ve efekt tetikleyicileri ----
export function sfxTick(dt,nk){if(!AC)return;const t=AC.currentTime;const ins=!!player.inside;
 AMBF.frequency.setTargetAtTime(ins?700:16000,t,.15);
 const d=dOf(player.x,player.z);const base={carsi:.55,plaza:.5,sanayi:.6,site:.45,kuyulu:.4,ihlamur:.42,dere:.35,bahce:.22,park:.15}[d]||.4;let nearCars=0;for(const a of aiCars)if(Math.hypot(a.m.position.x-player.x,a.m.position.z-player.z)<45)nearCars++;
 SN.traffic.g.gain.setTargetAtTime(Math.min(.5,(base*.35+nearCars*.03)*(1-nk*.55))*(ins?.5:1),t,.4);
 const dw=(player.z>MZ[2])?Math.abs(player.x-RX):999;const dp=PL.park?Math.hypot(player.x-PL.park.x,player.z-PL.park.z):999;const dfn=PL.plaza?Math.hypot(player.x-PL.plaza.x,player.z-PL.plaza.z):999;
 SN.water.g.gain.setTargetAtTime(Math.max(0,1-dw/45)*.09+Math.max(0,1-dp/60)*.04+Math.max(0,1-dfn/25)*.08,t,.3);
 const ri=Math.min(1.5,WX.rain);SN.rain.g.gain.setTargetAtTime(ri*.13*(ins?.6:1),t,.5);SN.rain2.g.gain.setTargetAtTime(ri*.1,t,.5);SN.wind.g.gain.setTargetAtTime((WX.storm*.14+WX.snow*.05+WX.cloud*.012)*(ins?.4:1),t,.6);SN.wind.f.frequency.setTargetAtTime(300+Math.sin(t*.3)*120,t,.5);
 const kahve=ins&&player.inside!=='home'&&['kahve','kafe'].includes(player.inside.int);SN.murmur.g.gain.setTargetAtTime(kahve?.05:0,t,.4);
 // rastgele ortam olayları
 setAmbT(ambT - (dt));if(ambT<=0){setAmbT(randomRange(.6,1.6));const h=(clockMinutes/60)%24;if(!ins){const green=['bahce','park'].includes(d)?2.5:d==='dere'?1.4:.8;
   if(nk<.5&&WX.rain<.3&&random()<.22*green)SFX.bird();if(nk<.5&&WX.rain<.5&&random()<.035*(d==='dere'?2.5:1))SFX.gull();if(nk>.5&&WX.rain<.2&&random()<.5*(green>1?1.4:.6))SFX.cricket();if(nk>.6&&random()<.03)SFX.dog();if(d==='sanayi'&&h>8&&h<19&&random()<.25)SFX.clank();if(['carsi','plaza','kuyulu'].includes(d)&&nk<.6&&random()<.06)SFX.farHorn();}
  else if(player.inside!=='home'&&player.inside.int==='kahve'&&random()<.5)SFX.tavla();}
 // ayak sesleri
 if(!player.car){const ph=Math.floor(player.t/Math.PI);if(ph!==lastStepPh){setLastStepPh(ph);const kind=ins?'wood':WX.acc>.4?'snow':WX.wet>.4?'wet':'hard';SFX.step(kind,keysDown['shift']||runToggle);}}
 // araç: kapı, motor, kayma, çarpma
 if(player.car!==lastCar){SFX.carDoor();if(player.car){showRadio();}setLastCar(player.car);}
 const E=SN.eng;if(player.car){const v=Math.abs(player.car.v);const gear=Math.min(4,Math.floor(v/6.5));const rpm=(v-gear*6.5)/6.5;const thr=(keysDown['w']||keysDown['arrowup']||keysDown['s']||keysDown['arrowdown']||(isTouch&&Math.abs(joystick.y)>.2))?1:0;
  const f=38+rpm*48+gear*9+thr*6;E.e1.frequency.setTargetAtTime(f,t,.06);E.e2.frequency.setTargetAtTime(f*.5,t,.06);E.ef.frequency.setTargetAtTime(300+rpm*600+thr*500,t,.08);E.eg.gain.setTargetAtTime((.045+thr*.04)*(paused?0:1),t,.08);
  const turn=(keysDown['a']||keysDown['d']||keysDown['arrowleft']||keysDown['arrowright']||(isTouch&&Math.abs(joystick.x)>.6));SN.skid.gain.setTargetAtTime(turn&&v>13?Math.min(.08,(v-13)*.01):0,t,.05);
  if(prevV>5&&v<prevV*.45)SFX.crash(Math.min(1,prevV/18));setPrevV(v);}else{E.eg.gain.setTargetAtTime(0,t,.1);SN.skid.gain.setTargetAtTime(0,t,.05);setPrevV(0);}
 if(player.inside!==lastInside){SFX.door(!!(player.inside&&player.inside!=='home')||!!(lastInside&&lastInside!=='home'));setLastInside(player.inside);}}
export function horn(){if(player.car){SFX.horn();for(const a of pedestrians){if(Math.hypot(a.m.position.x-player.x,a.m.position.z-player.z)<14)a.pause=.8;}}}
// telefon: hava ve radyo uygulamaları
APPS.splice(4,0,['wx','Hava','#3a8fd0','☁'],['radio','Radyo','#c0392b','♫']);
export const _renderPhoneA=renderPhone;
setRenderPhone(function(){if(PH.view==='wx'){const B=byId('pBody');B.innerHTML='';byId('pTime').textContent=fmtT(clockMinutes);B.append(phHead('Hava Durumu'));const T=WXS[WX.cur],N=WXS[WX.next];const cd=phEl('div','pcard hi');cd.append(phEl('small','','ŞU AN · KUYULU'),phEl('div','pbig',T.i+' '+byId('wx').textContent.split('·')[1]),phEl('div','',T.n));B.append(cd);
  const n=phEl('div','pcard');n.append(phEl('small','','SIRADAKİ'),phEl('div','',N.i+' '+N.n+' · yaklaşık '+Math.max(1,Math.round(WX.tLeft/60))+' saat sonra'));B.append(n);
  const tip={acik:'Bisiklet havası. Gülbahçe parkı kalabalık olur.',bulutlu:'Şemsiyeni yanına al, belli olmaz.',yagmur:'Yollar kaygan, yavaş sür. Esnaf erken kapatabilir.',firtina:'Dışarı çıkma diyeceğim ama sen yine çıkarsın.',sis:'Görüş düşük, farlarını yak, yavaş git.',kar:'Kar yağıyor! Çocuklar sokakta, yollar buz.'}[WX.cur];B.append(phEl('div','pcard',tip));
  if(!SET.wxOn)B.append(phEl('div','pempty','Hava değişimi ayarlardan kapalı.'));return;}
 if(PH.view==='radio'){const B=byId('pBody');B.innerHTML='';byId('pTime').textContent=fmtT(clockMinutes);B.append(phHead('Radyo'));STATIONS.forEach((s,i)=>{const r=phEl('button','pthr');const av=phEl('i','pav',s.id==='off'?'×':'♫');av.style.background=i===radioSt?'#f2b134':'#3a3a42';const tx=phEl('div','');tx.append(phEl('b','',s.n),phEl('span','',s.s||'Sessizlik'));r.append(av,tx);r.onclick=()=>{setRadioSt(i);MUS.st=i;showRadio();renderPhone();};B.append(r);});
  const k=phEl('div','pcard');const b=phEl('button','pbtn'+(SET.walkMus?'':' alt'),SET.walkMus?'Kulaklık: açık':'Kulaklık: kapalı');b.onclick=()=>{SET.walkMus=!SET.walkMus;saveSet();renderPhone();};k.append(phEl('div','','Yürürken de dinlemek için kulaklığı tak. Arabada radyo kendiliğinden çalar.'),b);B.append(k);return;}
 _renderPhoneA();});

buildPrecip();
