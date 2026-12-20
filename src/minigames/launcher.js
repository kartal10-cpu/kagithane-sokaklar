// Mini oyunları başlatan menü.
import { randomPick } from '../core/utils.js';
import { money } from '../core/state.js';
import { addItem, addMoney, toast } from '../ui/dialogue.js';
import { saveGame } from '../systems/save.js';
import { PH } from '../ui/phone.js';
import { addSkillXp } from '../player/skills.js';
import { openMG } from './core.js';
import { TV } from './tavla.js';
import { OK } from './okey.js';
import { BL } from './bilardo.js';
import { LG } from './langirt.js';
import { addRelationship } from '../npc/relationships.js';

// ---------- MİNİ OYUN BAŞLATICI ----------
export const GAMES={tavla:[TV,900,560],okey:[OK,900,600],bilardo:[BL,900,480],langirt:[LG,800,460]};
export function startGame(k,opp,relId){setTimeout(()=>{const [g,W,H]=GAMES[k];const o={opp,onEnd:res=>{if(!res||res.quit){toast('Oyun yarıda kaldı','');return;}if(relId)addRelationship(relId,res.win?3:5);if(res.win){toast('Kazandın!',k==='tavla'||k==='okey'?'Çaylar rakipten!':'Tebrikler');addSkillXp('ikna',15);}else if(!res.draw){if(money>=10){addMoney(-10);toast('Kaybettin','Çay parası senden (₺ 10)');}}PH.stats['mg_'+k]=(PH.stats['mg_'+k]||0)+(res.win?1:0);saveGame();}};if(k==='okey')o.opps=['Hüsnü Amca','Cengo','Emekli Rıfat'];openMG(g,o,W,H);},150);}
export function mgKeeperChoices(T_,Sh,ch){if(T_==='kahve')ch.unshift({t:'Tavla oyna',go:()=>{startGame('tavla',randomPick(['Emekli Rıfat','Ocakçı Hamdi','Muhtar Necati']));return[];}},{t:'Okey masasına otur',go:()=>{startGame('okey');return[];}});
 if(Sh.id==='kose'||Sh.id==='dem')ch.unshift({t:'Langırt oyna',go:()=>{startGame('langirt',randomPick(['Garson Emre','Üniversiteli Can','Kurye Mert']));return[];}});if(Sh.id==='dem')ch.unshift({t:'Bilardo oyna',go:()=>{startGame('bilardo',randomPick(['Plazacı Tolga','Kuzen Berk']));return[];}});
 if(Sh.id==='cicek')ch.unshift({t:'Çiçek buketi al (₺ 120)',if:()=>money>=120,go:()=>{addMoney(-120);addItem('Çiçek buketi');return['Mis gibi kokuyor, alan çok sevinecek!'];}});}
