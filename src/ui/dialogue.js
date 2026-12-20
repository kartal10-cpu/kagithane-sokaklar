// Konuşma kutusu, para ekleme, çanta, kısa bildirimler (toast) ve ekran kararması.
import { $ } from '../core/utils.js';
import { isTouch } from '../core/renderer.js';
import { BAG, S, money, setMoney } from '../core/state.js';
import { PH, SFX, markMet, started, tryLock, unlock } from '../game.js';

// ---------------- dialogue ----------------
export const dlg={open:false,q:[],cur:null,end:null};
export function say(who,lines,end){dlg.q=lines.map(l=>typeof l==='string'?{who,t:l}:Object.assign({who},l));dlg.end=end||null;dlg.open=true;$('dlg').style.display='block';nextLine();}
export function nextLine(){if(!dlg.q.length){closeDlg();return;}const L=dlg.q.shift();if(L.fn){L.fn();if(!L.t){nextLine();return;}}dlg.cur=L;markMet(L.w||L.who);SFX.blip();$('dWho').textContent=L.w||L.who;$('dTxt').textContent=L.t;const ch=$('dCh');ch.innerHTML='';
 if(L.ch){unlock();$('dNext').style.display='none';L.ch.forEach((c,i)=>{const b=document.createElement('button');b.textContent=(i+1)+'. '+c.t;if(c.if&&!c.if())b.disabled=true;b.addEventListener('click',e=>{e.stopPropagation();choose(i);});ch.appendChild(b);});const f=ch.querySelector('button:not(:disabled)');if(f&&!isTouch)f.focus({preventScroll:true});}else $('dNext').style.display='block';}
export function choose(i){const L=dlg.cur;if(!L||!L.ch)return;const c=L.ch[i];if(!c||(c.if&&!c.if()))return;const r=c.go&&c.go();if(r&&r.length)dlg.q=r.map(l=>typeof l==='string'?{who:L.who,t:l}:Object.assign({who:L.who},l)).concat(dlg.q);nextLine();}
export function closeDlg(){dlg.open=false;$('dlg').style.display='none';tryLock();const e=dlg.end;dlg.end=null;if(e)e();}
$('dlg').addEventListener('click',()=>{if(dlg.cur&&!dlg.cur.ch)nextLine();});
export function addMoney(v){setMoney(money + (v));if(v&&started)SFX.coin(v);if(v>0)PH.stats.earn+=v;else PH.stats.spend-=v;$('money').textContent='₺ '+money.toLocaleString('tr-TR');if(v)toast((v>0?'+':'')+v.toLocaleString('tr-TR')+' ₺','');}
export function bagText(){const e=Object.entries(BAG).filter(a=>a[1]>0);$('bag').textContent=e.length?'Çanta: '+e.map(([k,v])=>v>1?k+' ×'+v:k).join(', '):'';}
export function addItem(n,c){BAG[n]=(BAG[n]||0)+(c||1);if(BAG[n]<=0)delete BAG[n];bagText();}
export function toast(a,b){const t=$('toast');t.innerHTML='';t.append(a);if(b){const s=document.createElement('small');s.textContent=b;t.append(s);}t.style.opacity=1;clearTimeout(toast.h);toast.h=setTimeout(()=>t.style.opacity=0,2400);}
export function fadeDo(text,fn){const f=$('fade');f.textContent=text||'';f.style.opacity=1;setTimeout(()=>{fn();setTimeout(()=>f.style.opacity=0,450);},500);}
export const F=S.f;export const W_=(w,t)=>({w,t});// speaker override
