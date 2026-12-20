// Yetenekler ve seviyeleri (sürüş, dayanıklılık, ikna, ustalık).
import { toast } from '../ui/dialogue.js';
import { SK } from './stats.js';

// ---------- yetenekler ----------
export const SKN={drive:'Sürüş',stam:'Dayanıklılık',ikna:'İkna',usta:'Ustalık'};export const SKT=[0,120,350,800,1600];
export const skLvl=k=>{let l=1;for(let i=1;i<SKT.length;i++)if(SK[k]>=SKT[i])l=i+1;return l;};
export const skMul=(k,p)=>1+(skLvl(k)-1)*p;
export function skXP(k,v){const before=skLvl(k);SK[k]+=v;const after=skLvl(k);if(after>before)toast(SKN[k]+' seviye '+after+'!',{drive:'Araç daha hızlı ve çevik',stam:'Daha uzun ve hızlı koşarsın',ikna:'Pazarlık ve ikna şansın arttı',usta:'Tamir işleri daha çok kazandırır'}[k]);}
