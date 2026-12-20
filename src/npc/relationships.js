// İlişkiler: karakterlerle yakınlık puanı, hediyeler.
import { randomPick } from '../core/utils.js';
import { bag, storyState } from '../core/state.js';
import { F, addItem, say, toast } from '../ui/dialogue.js';
import { CONTACTS, PH } from '../ui/phone.js';
import { dayIndex } from '../systems/calendar.js';
import { NEED } from '../player/stats.js';
import { EDIBLE } from '../player/needs.js';
import { SQ, SQDEF, sqStart, sqTalk, startGame } from '../game.js';

// ---------- İLİŞKİLER ----------
export const REL={anne:40,elif:40,ali:15,husnu:15,cengo:20,sukru:10,yasar:10,kemal:15,deniz:10,gulsum:10};export const F_SQ={};
export const relFlag=id=>({cengo:(F.cengo||0)*8,deniz:(F.deniz||0)*8,elif:(F.elif||0)*8,husnu:F.hastane?15:0,sukru:storyState.sig&&storyState.sig.sukru?5:0,yasar:storyState.sig&&storyState.sig.yasar?5:0,gulsum:storyState.sig&&storyState.sig.gulsum?8:0,kemal:storyState.sig&&storyState.sig.kemal?5:0}[id]||0)+(F.itibar||0)*2;
export const relOf=id=>Math.max(0,Math.min(100,(REL[id]||0)+relFlag(id)));
export const relLv=v=>v>=75?'Can dostu':v>=50?'Yakın dost':v>=25?'Dost':'Tanıdık';
export function relAdd(id,v){if(REL[id]==null)return;const b=relOf(id);REL[id]+=v;const a=relOf(id);if(Math.floor(a/25)>Math.floor(b/25)){toast((CONTACTS[id]||{n:id}).n+': '+relLv(a),a>=50&&SQDEF[id]&&!SQ.done.has(id)?'Sana özel bir derdi var, konuş':'Aranız daha iyi');}}
export const LIKES={cengo:['Çikolata','Dürüm','Pide'],deniz:['Çiçek buketi','Latte','Limonata'],husnu:['Türk kahvesi','Simit','Çay'],kemal:['Çay','Simit','Poğaça'],sukru:['Çikolata','Kolonya'],yasar:['Kolonya','Türk kahvesi'],gulsum:['Çiçek buketi','Kolonya','Beyaz peynir'],ali:['Çikolata','Bayram şekeri','Simit'],elif:['Çikolata','Çiçek buketi'],anne:['Çiçek buketi','Kolonya']};
export const GIFTABLE=n=>!!(EDIBLE[n]||['Çiçek buketi','Kolonya','Hediyelik'].includes(n));
export function relTalk(n,line){const id=n.id,day=dayIndex();if(REL[id]==null){say(n.name,[line]);return;}if(!PH.sent['rt'+id+day]){PH.sent['rt'+id+day]=1;relAdd(id,2);}
 // yan görev adımı?
 if(SQ.active&&sqTalk(id))return;
 const ch=[];const gifts=Object.keys(bag).filter(k=>bag[k]>0&&GIFTABLE(k));
 if(gifts.length)ch.push({t:'Hediye ver',go:()=>[{t:'Ne vereceksin?',ch:gifts.slice(0,7).map(g=>({t:g,go:()=>{addItem(g,-1);const lk=(LIKES[id]||[]).includes(g);relAdd(id,lk?9:4);return[lk?randomPick(['Ooo! En sevdiğim, nereden bildin?','Bayıldım, sağ ol evladım!','Vay be, tam da canım çekiyordu!']):randomPick(['Sağ ol, ne gerek vardı.','Teşekkür ederim, düşünmen yeter.'])];}})).concat([{t:'Vazgeç',go:()=>[]}])}]});
 if(id==='husnu')ch.push({t:'Tavla atalım mı Amca?',go:()=>{startGame('tavla','Hüsnü Amca',id);return[];}},{t:'Okey masası kuralım',go:()=>{startGame('okey',null,id);return[];}});
 if(id==='cengo')ch.push({t:'Bilardo oynayalım mı kanka?',go:()=>{startGame('bilardo','Cengo',id);return[];}},{t:'Langırt?',go:()=>{startGame('langirt','Cengo',id);return[];}});
 if(id==='cengo'&&F_SQ.cengoOcak&&!PH.sent['cay'+day])ch.push({t:'Bir çay ver kanka',go:()=>{PH.sent['cay'+day]=1;NEED.en=Math.min(100,NEED.en+15);return['Al kardeşim, ocağın ilk çayı hep senin. Bedava, söz söz!'];}});
 const q=SQDEF[id];if(q&&!SQ.done.has(id)&&!SQ.active&&relOf(id)>=50)ch.unshift({t:'★ '+q.t,go:()=>[{t:q.intro,ch:[{t:'Tamam, hallederim.',go:()=>{sqStart(id);return['Sağ ol! Biliyordum, sana güvenilir.'];}},{t:'Şimdi olmaz.',go:()=>['Peki, aklında olsun.']}]}]});
 ch.push({t:'Görüşürüz',go:()=>[]});const v=relOf(id);say(n.name,[{t:line,ch,w:n.name+' · '+relLv(v)}]);}
