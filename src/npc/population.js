// Park etmiş arabalar, yaya ve trafik kalabalığının oluşturulması.
import { rnd } from '../core/utils.js';
import { scene } from '../core/renderer.js';
import { EDGES } from '../world/layout.js';
import { AI, P, PARKED, PEDS, clockMin } from '../core/state.js';
import { Q, makeVeh, spawnAI, spawnParkedNear, spawnPedD, vehMesh } from '../game.js';

// ---------------- traffic & pedestrians ----------------
export function makeParked(x,z,h,o){o=o||{};const m=vehMesh(o.type||'sedan',o);const c={m,x,z,h,v:0,pitch:0,name:o.name||'Araba'};m.position.set(x,0,z);m.rotation.y=h;makeVeh(c,o);PARKED.push(c);return c;}
export const nightK=()=>{const h=(clockMin/60)%24;return h<5.5||h>20.5?1:h<7?(7-h)/1.5:h>19?(h-19)/1.5:0;};
export function edgePos(e,s,dir,lane){const A=e.A,B=e.B;const dx=(B.x-A.x)/e.len,dz=(B.z-A.z)/e.len;const fx=dx*dir,fz=dz*dir;const x=A.x+dx*s,z=A.z+dz*s;return {x:x-fz*lane,z:z+fx*lane,fx,fz};}
export function randomEdgeNear(x,z,rmin,rmax,flt){for(let k=0;k<25;k++){const e=EDGES[Math.floor(rnd()*EDGES.length)];if(flt&&!flt(e))continue;const mx=(e.A.x+e.B.x)/2,mz=(e.A.z+e.B.z)/2;const d=Math.hypot(mx-x,mz-z);if(d>rmin&&d<rmax)return e;}return null;}
export const LINES=[["Abi saat kaç? ...Eyvallah."],["Bu mahallede herkes herkesi tanır. Sen Hayri'nin oğlu musun? Allah rahmet eylesin, iyi adamdı."],["Kira yine artmış. Bu gidişle Yenikent'e taşınamayız, burada da kalamayız."],["Ferhat İnşaat'ın afişlerini gördün mü? 'Geleceğe yatırım' diyolar. Kimin geleceği?"],["Kafa yapma bilader, maç var bu akşam."],["Evladım, iyi günler. Annene selam söyle."],["Çınaraltı'nda çay hâlâ beş lira. Başka yerde bulamazsın."],["Sanayide iş var diyolar, ama Kadir'in adamları dolaşıyo."],["Dereboyu'nda balık tutan çocuklar var hâlâ, inanır mısın?"],["Bu gece meydanda konser varmış, sen de gel."],["Otobüs yine gecikti. Bu mahallede her şey gecikir zaten."]];
export function updatePop(){const nk=nightK();
 for(let i=AI.length-1;i>=0;i--){const a=AI[i];if(!a.chase&&Math.hypot(a.m.position.x-P.x,a.m.position.z-P.z)>360){scene.remove(a.m);AI.splice(i,1);}}
 if(AI.length<(17-nk*9)*Q.pop){const e=randomEdgeNear(P.x,P.z,80,300);if(e){spawnAI(e);}}
 for(let i=PEDS.length-1;i>=0;i--){const a=PEDS[i];if(Math.hypot(a.m.position.x-P.x,a.m.position.z-P.z)>200){scene.remove(a.m);PEDS.splice(i,1);}}
 spawnPedD();
 for(let i=PARKED.length-1;i>=0;i--){const c=PARKED[i];if(c.keep||c===P.car)continue;if(Math.hypot(c.x-P.x,c.z-P.z)>240){scene.remove(c.m);PARKED.splice(i,1);}}
 spawnParkedNear();}
