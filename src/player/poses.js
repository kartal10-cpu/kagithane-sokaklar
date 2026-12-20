// Zıplama, oturma ve el sallama.
import { pk } from '../core/utils.js';
import { BENCHES } from '../world/cityBuild.js';
import { walkAnim } from '../world/models.js';
import { P, PEDS } from '../core/state.js';
import { dlg, toast } from '../ui/dialogue.js';
import { ROOM } from '../world/interiors.js';
import { seatPose } from '../vehicles/vehicleModels.js';
import { bubble } from '../world/events/market.js';

// ---------- zıplama, oturma, el sallama ----------
P.jy=0;P.vy=0;P.seat=null;P.wave=0;
export function jump(){if(P.car||P.inside||P.seat||P.danceT>0||dlg.open)return;if(P.jy<=0.001){P.vy=4.8;}}
export function sitToggle(){if(P.car||dlg.open)return;if(P.seat){standUp();return;}if(P.inside){if(['kahve','kafe'].includes(ROOM&&ROOM.T)){P.seat={inside:true,y:.0};seatPose(P.m);P.m.position.y=-.35;toast('Oturdun','Hareket edince kalkarsın');}return;}
 const b=BENCHES.find(b=>Math.hypot(b[0]-P.x,b[1]-P.z)<2);if(b){P.seat={x:b[0]-Math.sin(b[2])*.15,z:b[1]-Math.cos(b[2])*.15,h:b[2]+Math.PI,y:.05};}else P.seat={x:P.x,z:P.z,h:P.m.rotation.y,y:-.42,ground:true};P.x=P.seat.x;P.z=P.seat.z;P.h=P.seat.h;toast('Oturdun','Dinlenirken enerjin yavaşça dolar');}
export function standUp(){if(!P.seat)return;P.seat=null;walkAnim(P.m,0,0);P.m.userData.armL.rotation.x=P.m.userData.armR.rotation.x=0;}
export function wave(){if(P.car||P.inside||dlg.open)return;P.wave=1.8;let n=0;for(const a of PEDS){if(n>=2)break;const d=Math.hypot(a.m.position.x-P.x,a.m.position.z-P.z);if(d<10&&!a.custom){n++;if(!a.sit)a.m.rotation.y=Math.atan2(P.x-a.m.position.x,P.z-a.m.position.z);a.pause=Math.max(a.pause,1.5);bubble(a.m,pk(['Selam!','Merhaba komşu!','Hayırlı günler!','Ooo Barış!','Selamün aleyküm!']),2.5);}}}
export function poseTick(dt){if(!P.m)return;const u=P.m.userData;
 if(P.jy>0||P.vy>0){P.vy-=13*dt;P.jy=Math.max(0,P.jy+P.vy*dt);if(P.jy===0)P.vy=0;P.m.position.y+=P.jy;if(u.kneeL){const k=P.jy>0?.7:0;u.kneeL.rotation.x=u.kneeR.rotation.x=k;u.legL.rotation.x=u.legR.rotation.x=-k*.5;}}
 if(P.seat&&!P.seat.inside){if(P.lastMove>0||P.car){standUp();}else{P.x=P.seat.x;P.z=P.seat.z;P.m.position.set(P.x,P.seat.y,P.z);P.m.rotation.y=P.seat.h;seatPose(P.m);u.armL.rotation.x=u.armR.rotation.x=-.4;}}
 if(P.seat&&P.seat.inside){if(P.lastMove>0)standUp();else{P.m.position.y=-.35;seatPose(P.m);}}
 if(P.wave>0){P.wave-=dt;u.armR.rotation.x=-2.7;u.armR.rotation.z=-.3+Math.sin(P.wave*14)*.35;if(u.elbR)u.elbR.rotation.x=-.4;if(P.wave<=0){u.armR.rotation.z=0;}}
 // nefes alma
 if(!P.car&&!(P.lastMove>0)&&u.torso){const b=Math.sin(performance.now()/700)*.012;u.torso.scale.y=1+b;u.head.position.y=1.85+b*.6;}}
