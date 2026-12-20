// Açlık ve enerji, yemek yeme.
import { byId } from '../core/utils.js';
import { bag, player } from '../core/state.js';
import { addItem, toast } from '../ui/dialogue.js';
import { keysDown, runToggle } from '../core/input.js';
import { NEED } from './stats.js';
import { skLvl } from './skills.js';

// ---------- açlık ve enerji ----------
export const EDIBLE={'Ekmek':[15,0],'Simit':[20,0],'Poğaça':[18,0],'Sigara böreği':[25,0],'Çikolata':[10,8],'Su':[0,3],'Tost':[30,0],'Latte':[0,20],'Limonata':[2,8],'Çay':[0,12],'Türk kahvesi':[0,18],'Domates':[6,0],'Biber':[5,0],'Patlıcan':[5,0],'Limon':[2,0],'Portakal':[9,3],'Elma':[9,2],'Salatalık':[6,0],'Kiraz':[10,2],'Beyaz peynir':[20,0],'Zeytin':[12,0],'Bayram şekeri':[3,3],'Dürüm':[45,0],'Pide':[50,0],'Balık ekmek':[45,0],'Satılık simit':[20,0]};
export let needWarn={};
export function needTick(dt){const run=(keysDown['shift']||runToggle)&&!player.car&&!player.inside&&(Math.abs(player.lastMove||0)>0);const sit=!!player.seat;
 NEED.hun=Math.max(0,NEED.hun-dt*100/(16*60)*(run?1.4:1));NEED.en=Math.max(0,Math.min(100,NEED.en-dt*100/(18*60)*(run?2.2*(1-.08*(skLvl('stam')-1)):player.car?.6:1)+(sit?dt*.25:0)));
 for(const [k,lv,msg] of [['hun',25,'Karnın acıktı · Y ile çantadan atıştır'],['hun',8,'Çok açsın! Yavaşlıyorsun'],['en',20,'Yoruldun · evde uyu ya da otur dinlen'],['en',8,'Bitkinsin, koşamıyorsun']]){const key=k+lv;if(NEED[k]<lv&&!needWarn[key]){needWarn[key]=true;toast(k==='hun'?'Açlık':'Yorgunluk',msg);}if(NEED[k]>lv+8)needWarn[key]=false;}
 byId('nHun').style.width=NEED.hun+'%';byId('nEn').style.width=NEED.en+'%';byId('nHun').style.background=NEED.hun<20?'#e74c3c':'#e0a02a';byId('nEn').style.background=NEED.en<20?'#e74c3c':'#63b3ff';}
export const canRun=()=>NEED.en>8;
export function eat(name){const v=EDIBLE[name];if(!v||!bag[name])return false;addItem(name,-1);NEED.hun=Math.min(100,NEED.hun+v[0]);NEED.en=Math.min(100,NEED.en+v[1]);toast(name,(v[0]?'Tokluk +'+v[0]:'')+(v[0]&&v[1]?' · ':'')+(v[1]?'Enerji +'+v[1]:''));return true;}
export function snack(){const it=Object.keys(bag).filter(k=>EDIBLE[k]&&bag[k]>0);if(!it.length){toast('Çantada yiyecek yok','Fırından, marketten ya da pazardan al');return;}const want=NEED.hun<NEED.en?'h':'e';it.sort((a,b)=>(EDIBLE[b][want==='h'?0:1])-(EDIBLE[a][want==='h'?0:1]));eat(it[0]);}
