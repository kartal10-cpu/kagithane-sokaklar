// Mini oyun penceresi: açma, kapama, düğmeler, fare/dokunma.
import { byId } from '../core/utils.js';
import { clearKeys } from '../ui/pause.js';
import { tryLockPointer, unlockPointer } from '../game.js';

// ================= AŞAMA F: mini oyunlar =================
export const MG={on:false,g:null,o:null,W:900,H:560};export const mgc=byId('mgc'),mx=mgc.getContext('2d');
export function openMG(game,o,W,H){unlockPointer();MG.on=true;MG.g=game;MG.o=o||{};MG.W=W;MG.H=H;mgc.width=W;mgc.height=H;byId('mg').style.display='flex';byId('mgT').textContent=game.title;byId('mgMsg').textContent='';byId('mgS').textContent='';setButtons([]);clearKeys();game.init(MG.o);}
export function closeMG(res){if(!MG.on)return;MG.on=false;byId('mg').style.display='none';tryLockPointer();const o=MG.o;MG.g=null;if(o&&o.onEnd)setTimeout(()=>o.onEnd(res),50);}
export function setButtons(L){const b=byId('mgBar');b.innerHTML='';for(const x of L){const e=document.createElement('button');e.textContent=x.t;if(x.dis)e.disabled=true;e.onclick=ev=>{ev.stopPropagation();x.f();};b.appendChild(e);}}
export const mgMsg=t=>byId('mgMsg').textContent=t;
export function mgPos(e){const r=mgc.getBoundingClientRect();return [(e.clientX-r.left)/r.width*MG.W,(e.clientY-r.top)/r.height*MG.H];}
mgc.addEventListener('pointerdown',e=>{if(!MG.on)return;e.preventDefault();mgc.setPointerCapture(e.pointerId);const [x,y]=mgPos(e);MG.g.down&&MG.g.down(x,y);});
mgc.addEventListener('pointermove',e=>{if(!MG.on)return;const [x,y]=mgPos(e);MG.g.move&&MG.g.move(x,y);});
mgc.addEventListener('pointerup',e=>{if(!MG.on)return;const [x,y]=mgPos(e);MG.g.up&&MG.g.up(x,y);});
byId('mgX').addEventListener('click',()=>{if(MG.g&&MG.g.done)closeMG(MG.g.result);else closeMG({quit:true});});
export function mgKey(k,e){if(k==='escape'){byId('mgX').click();return;}if(MG.g&&MG.g.key)MG.g.key(k,e);}
export function mgTick(dt){if(!MG.on)return;MG.g.update&&MG.g.update(dt);MG.g.draw(mx);}
export function rrect(c,x,y,w,h,r){c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath();}
