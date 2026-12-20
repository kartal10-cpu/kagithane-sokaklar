// Araba radyosu: kodla üretilen müzik istasyonları.
import { byId } from '../core/utils.js';
import { isTouch } from '../core/renderer.js';
import { player } from '../core/state.js';
import { toast } from '../ui/dialogue.js';
import { SET } from './settings.js';
import { paused } from '../ui/pause.js';
import { AC, DR, MUSB, SFX, SN, bassN, epiano, mtof, padC, pluck, tone } from './audio.js';

// ---- radyo istasyonları (üretken müzik) ----
export const HICAZ=[62,63,66,67,69,70,72,74,75,78,79,81];
export const STATIONS=[
 {id:'dere',n:'Dere FM',s:'Türk halk · arabesk',bpm:96},
 {id:'lofi',n:'Lo-fi Sokak',s:'Sakin ritimler',bpm:76},
 {id:'sanayi',n:'Sanayi Beat',s:'Sokak ritmi',bpm:88},
 {id:'off',n:'Radyo kapalı',s:'',bpm:90}];
export const MUS={st:0,next:0,step:0,mel:4,mel2:0,on:false,want:0,cur:0};
export function musicStep(stp,t){const st=STATIONS[MUS.st];const s16=stp%16,bar=Math.floor(stp/16);const D=MUSB;const sd=60/st.bpm/4;
 if(st.id==='dere'){const ch=[[50,54,57],[48,51,55],[43,46,50],[50,54,57]][Math.floor(bar/2)%4];
  if(s16===0||s16===8)DR.dum(t,1,D);if(s16===3||s16===6||s16===12)DR.tek(t,.9,D);if((s16===10||s16===14||s16===15)&&Math.random()<.6)DR.ka(t,.8,D);
  if(s16===0&&bar%2===0){padC(t,ch.map(mtof),sd*32,.022,D);bassN(t,mtof(ch[0]-12),sd*14,.25,D);}
  if(s16%2===0&&Math.random()<(s16%4===0?.85:.6)){let m=MUS.mel+(Math.random()<.5?-1:1)*(Math.random()<.8?1:2);if(bar%4===3&&s16>=12)m=Math.max(0,m-1);m=Math.max(0,Math.min(HICAZ.length-1,m));MUS.mel=m;if(bar%4===3&&s16===14)MUS.mel=0;
   if(Math.random()<.18)pluck(t-sd*.5,mtof(HICAZ[Math.min(HICAZ.length-1,m+1)]),.15,.06,D);pluck(t,mtof(HICAZ[MUS.mel]),sd*3.5,.13,D);}}
 else if(st.id==='lofi'){const sw=(s16%2===1)?sd*.33:0;t+=sw;const chords=[[53,57,60,64],[52,55,59,62],[50,53,57,60],[48,52,55,59]];const ch=chords[bar%4];
  if(s16===0||s16===10)DR.kick(t,.8,D);if(s16===4||s16===12)DR.snare(t,.55,D);if(s16%2===0)DR.hat(t,s16%4===0?.7:.45,D);if(Math.random()<.35)DR.crackle(t+Math.random()*sd,D);
  if(s16===0){ch.forEach((m,i)=>epiano(t+i*.012,mtof(m),sd*14,.05,D));bassN(t,mtof(ch[0]-24),sd*8,.22,D);}if(s16===10)bassN(t,mtof(ch[0]-24+7),sd*5,.18,D);
  if(s16%2===0&&Math.random()<.22){const pen=[72,74,76,79,81,84];epiano(t,mtof(pen[Math.floor(Math.random()*pen.length)]),sd*4,.04,D);}}
 else if(st.id==='sanayi'){const roots=[45,41,48,43];const r=roots[bar%4];
  if(s16===0||s16===7||s16===10)DR.kick(t,1,D);if(s16===4||s16===12)DR.snare(t,.8,D);DR.hat(t,[.8,.35,.55,.35][s16%4],D,s16===14);
  if([0,3,6,10].includes(s16))bassN(t,mtof(r-12),sd*2.5,.3,D);if(s16===0||s16===6){const mn=[r+12,r+15,r+19];mn.forEach(m=>epiano(t,mtof(m),sd*3,.045,D));}
  if(bar%4===2&&s16%2===0&&Math.random()<.6){const pen=[69,72,74,76,79];tone('square',mtof(pen[Math.floor(Math.random()*5)]),t,.005,.025,sd*1.6,D);}}}
export function musicWant(){if(!AC)return 0;if(paused)return 0;if(player.inside&&player.inside!=='home'){const it=player.inside.int;if(it==='kafe'){return {st:1,v:.45};}if(it==='kahve')return {st:0,v:.4};return 0;}
 if(player.car&&STATIONS[MUS.st].id!=='off')return {st:MUS.st,v:1};if(SET.walkMus&&STATIONS[MUS.st].id!=='off')return {st:MUS.st,v:.6};return 0;}
export let radioSt=0;
export function musicTick(){if(!AC)return;const w=musicWant();const t=AC.currentTime;const target=w?w.v*SET.mus:0;MUSB.gain.setTargetAtTime(target,t,.25);
 if(w){if(MUS.st!==w.st){MUS.st=w.st;}if(!MUS.on){MUS.on=true;MUS.next=t+.05;MUS.step=0;}const sd=60/STATIONS[MUS.st].bpm/4;let n=0;while(MUS.next<t+.18&&n<12){musicStep(MUS.step,MUS.next);MUS.next+=sd;MUS.step++;n++;}}
 else if(MUS.on&&MUSB.gain.value<.002)MUS.on=false;
 SN.musF.frequency.setTargetAtTime(player.car?5200:(player.inside?3500:9000),t,.2);}
export function radioNext(){if(!player.car&&!SET.walkMus){toast('Radyo','Araçtayken R ile kanal değiştir');return;}radioSt=(radioSt+1)%STATIONS.length;MUS.st=radioSt;const s=STATIONS[radioSt];showRadio();SFX.click();}
export function showRadio(){const e=byId('radio');const s=STATIONS[radioSt];e.textContent='';const b=document.createElement('b');b.textContent='♫ '+s.n;e.append(b);if(s.s){const sp=document.createElement('span');sp.textContent=' · '+s.s;e.append(sp);}const k=document.createElement('small');k.textContent=isTouch?'Telefon › Radyo':'R: kanal değiştir';e.append(k);e.classList.add('on');clearTimeout(showRadio.h);showRadio.h=setTimeout(()=>e.classList.remove('on'),3500);}
setInterval(()=>{try{musicTick();}catch(e){}},40);

// Başka dosyalardan değiştirilebilmesi için (import edilen değişkene doğrudan atama yapılamaz):
export function setRadioSt(value) { return (radioSt = value); }
