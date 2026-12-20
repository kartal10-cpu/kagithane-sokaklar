// Banka, faturalar ve emlak; haftalık hesap.
import { seededRange } from '../core/utils.js';
import { storyState } from '../core/state.js';
import { CONTACTS, NAME2ID, sendMsg } from '../ui/phone.js';
import { weather } from '../world/weather.js';
import { dayIndex, dayOfWeek, hourOfDay } from './calendar.js';
import { BANK } from '../player/stats.js';

// ---------- banka, faturalar, emlak ----------
CONTACTS.banka={n:'Kent Bankası',r:'Mobil şube',c:'#1f6f5a'};NAME2ID['Kent Bankası']='banka';
export const propertyListings=[{id:'d1',n:'Kuyulu 1+1 daire',p:30000,inc:600},{id:'s1',n:'Dereboyu dükkân',p:22000,inc:450},{id:'d2',n:'Yenikent 2+1 daire',p:60000,inc:1300},{id:'w1',n:'Sanayi depo',p:40000,inc:900}];
export function weeklyTick(){const wk=Math.floor(dayIndex()/7);if(dayOfWeek()!==0||hourOfDay()<8||BANK.week>=wk)return;BANK.week=wk;let msg=[];
 const bl=[['Elektrik',seededRange(170,260)],['Su',seededRange(80,140)],['Doğalgaz',weather.cur==='kar'?seededRange(320,450):seededRange(110,260)],['İnternet',150]].map(([n,v])=>({n,v:Math.round(v/5)*5,due:dayIndex()+3,paid:false}));BANK.bills.push(...bl);msg.push('Yeni faturalar: ₺ '+bl.reduce((a,b)=>a+b.v,0).toLocaleString('tr-TR')+' (son ödeme 3 gün)');
 const inc=BANK.props.reduce((a,id)=>a+(propertyListings.find(p=>p.id===id)||{inc:0}).inc,0)+(['zafer','yarim','kurtulus'].includes(storyState.ending)?700:0);if(inc){BANK.acct+=inc;msg.push('Kira ve işletme geliri: +₺ '+inc.toLocaleString('tr-TR'));}
 const int=Math.round(BANK.acct*.01);if(int>0){BANK.acct+=int;msg.push('Faiz: +₺ '+int);}if(BANK.loan>0){const li=Math.round(BANK.loan*.05);BANK.loan+=li;msg.push('Kredi faizi: ₺ '+li+' (borç ₺ '+BANK.loan.toLocaleString('tr-TR')+')');}
 if(BANK.auto)autoPay();sendMsg('banka',msg.join(' · '));}
export function billsTick(){for(const b of BANK.bills){if(!b.paid&&!b.late&&dayIndex()>b.due){b.late=true;b.v=Math.round(b.v*1.1);sendMsg('anne',`Oğlum ${b.n.toLowerCase()} faturası gecikmiş, kapıya ihtar geldi. Bankadan öder misin?`);}}}
export function autoPay(){for(const b of BANK.bills){if(!b.paid&&BANK.acct>=b.v){BANK.acct-=b.v;b.paid=true;}}BANK.bills=BANK.bills.filter(b=>!b.paid||dayIndex()-b.due<7);}
