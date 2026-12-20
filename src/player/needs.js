// Açlık ve enerji, yemek yeme.
import { byId } from '../core/utils.js';
import { bag, player } from '../core/state.js';
import { addItem, toast } from '../ui/dialogue.js';
import { keysDown, runToggle } from '../core/input.js';
import { needs } from './stats.js';
import { skillLevel } from './skills.js';

// ---------- açlık ve enerji ----------
export const edibleItems={'Ekmek':[15,0],'Simit':[20,0],'Poğaça':[18,0],'Sigara böreği':[25,0],'Çikolata':[10,8],'Su':[0,3],'Tost':[30,0],'Latte':[0,20],'Limonata':[2,8],'Çay':[0,12],'Türk kahvesi':[0,18],'Domates':[6,0],'Biber':[5,0],'Patlıcan':[5,0],'Limon':[2,0],'Portakal':[9,3],'Elma':[9,2],'Salatalık':[6,0],'Kiraz':[10,2],'Beyaz peynir':[20,0],'Zeytin':[12,0],'Bayram şekeri':[3,3],'Dürüm':[45,0],'Pide':[50,0],'Balık ekmek':[45,0],'Satılık simit':[20,0]};
export let needWarnings={};
export function needTick(dt){const run=(keysDown['shift']||runToggle)&&!player.car&&!player.inside&&(Math.abs(player.lastMove||0)>0);const sit=!!player.seat;
 needs.hun=Math.max(0,needs.hun-dt*100/(16*60)*(run?1.4:1));needs.en=Math.max(0,Math.min(100,needs.en-dt*100/(18*60)*(run?2.2*(1-.08*(skillLevel('stam')-1)):player.car?.6:1)+(sit?dt*.25:0)));
 for(const [k,lv,msg] of [['hun',25,'Karnın acıktı · Y ile çantadan atıştır'],['hun',8,'Çok açsın! Yavaşlıyorsun'],['en',20,'Yoruldun · evde uyu ya da otur dinlen'],['en',8,'Bitkinsin, koşamıyorsun']]){const key=k+lv;if(needs[k]<lv&&!needWarnings[key]){needWarnings[key]=true;toast(k==='hun'?'Açlık':'Yorgunluk',msg);}if(needs[k]>lv+8)needWarnings[key]=false;}
 byId('nHun').style.width=needs.hun+'%';byId('nEn').style.width=needs.en+'%';byId('nHun').style.background=needs.hun<20?'#e74c3c':'#e0a02a';byId('nEn').style.background=needs.en<20?'#e74c3c':'#63b3ff';}
export const canRun=()=>needs.en>8;
export function eatItem(name){const v=edibleItems[name];if(!v||!bag[name])return false;addItem(name,-1);needs.hun=Math.min(100,needs.hun+v[0]);needs.en=Math.min(100,needs.en+v[1]);toast(name,(v[0]?'Tokluk +'+v[0]:'')+(v[0]&&v[1]?' · ':'')+(v[1]?'Enerji +'+v[1]:''));return true;}
export function snack(){const it=Object.keys(bag).filter(k=>edibleItems[k]&&bag[k]>0);if(!it.length){toast('Çantada yiyecek yok','Fırından, marketten ya da pazardan al');return;}const want=needs.hun<needs.en?'h':'e';it.sort((a,b)=>(edibleItems[b][want==='h'?0:1])-(edibleItems[a][want==='h'?0:1]));eatItem(it[0]);}
