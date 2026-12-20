// Halı saha maçına katılma.
import { byId } from '../../core/utils.js';
import { player, money } from '../../core/state.js';
import { addMoney, toast } from '../../ui/dialogue.js';
import { randomRange } from '../../core/periodic.js';
import { audioCtx, sfxBus, playTone } from '../../systems/audio.js';
import { EVDEF, evActive } from './calendar.js';
import { HS, updBoard } from './pitch.js';
import { skXP } from '../../player/skills.js';
import { relAdd } from '../../npc/relationships.js';

// ---------- HALI SAHA MAÇINA KATILMA ----------
export function inPitch(m){return HS.built&&Math.abs(player.x-HS.cx)<HS.W/2+m&&Math.abs(player.z-HS.cz)<HS.D/2+m;}
export function hsPrompt(){if(!HS.built||!evActive(EVDEF[2])||player.car)return '';if(HS.join){if(Math.hypot(player.x-HS.b.x,player.z-HS.b.z)<1.8)return '<kbd>E</kbd>Şut çek!';return '';}if(inPitch(5))return '<kbd>E</kbd>Maça katıl (5\'e 5, kırmızı takım)';return '';}
export function hsInteract(){if(!HS.built||!evActive(EVDEF[2])||player.car)return false;if(HS.join){if(Math.hypot(player.x-HS.b.x,player.z-HS.b.z)<1.8){const b=HS.b;const gx=HS.cx+HS.W/2,gz=HS.cz+randomRange(-1.8,1.8);const ax=Math.sin(player.h)*.5+(gx-b.x)/Math.hypot(gx-b.x,gz-b.z)*.5,az=Math.cos(player.h)*.5+(gz-b.z)/Math.hypot(gx-b.x,gz-b.z)*.5;const l=Math.hypot(ax,az)||1;b.vx=ax/l*18;b.vz=az/l*18;b.vy=1.5;if(audioCtx)playTone('sine',110,audioCtx.currentTime,.002,.3,.1,sfxBus,55);return true;}return false;}
 if(!inPitch(5))return false;const sub=HS.players.find(p=>p.t===0&&!p.gk);sub.out=true;sub.m.visible=false;HS.join={t:150};HS.score=[0,0];updBoard();HS.b.x=HS.cx;HS.b.z=HS.cz;HS.b.vx=HS.b.vz=0;player.x=HS.cx-6;player.z=HS.cz;toast('Maça katıldın!','Kırmızı takım · topa koşarak dokun, E ile şut çek');return true;}
export function hsTick(dt){const e=byId('hsHud');if(!HS.join){e.classList.remove('on');return;}HS.join.t-=dt;const t=Math.max(0,HS.join.t);e.classList.add('on');e.textContent=`MAÇ · Kırmızı ${HS.score[0]} – ${HS.score[1]} Mavi · ${Math.floor(t/60)}:${String(Math.floor(t%60)).padStart(2,'0')}`;
 if(!inPitch(12)||player.car){hsEnd(true);return;}if(HS.join.t<=0)hsEnd(false);}
export function hsEnd(forfeit){const [a,b]=HS.score;HS.players.forEach(p=>{p.out=false;});HS.join=null;byId('hsHud').classList.remove('on');
 if(forfeit){toast('Maçı bıraktın','Saha parasını sen ödedin (₺ 50)');addMoney(-Math.min(50,money));return;}
 if(a>b){addMoney(150);relAdd('cengo',4);skXP('stam',60);toast(`Kazandınız ${a}–${b}!`,'Maç parası karşı takımdan: +₺ 150');}else if(a<b){addMoney(-Math.min(50,money));skXP('stam',40);toast(`Kaybettiniz ${a}–${b}`,'Saha parası senden: ₺ 50');}else{skXP('stam',45);toast(`Berabere ${a}–${b}`,'Rövanş haftaya!');}}
