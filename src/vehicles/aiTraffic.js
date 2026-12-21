// Yapay zekâ trafiği: kendi kendine dolaşan arabalar.
import { angleDiff, randomPick, random } from '../core/utils.js';
import { aiCars, player, clockMinutes } from '../core/state.js';
import { edgePosition } from '../npc/population.js';
import { phoneState } from '../ui/phone.js';
import { randomRange } from '../core/periodic.js';
import { vehicleSpecs, createMotoMesh, createVehicleMesh } from './vehicleModels.js';
import { signals, signalState } from './trafficLights.js';
import { buses } from './transit.js';
import { chase, startChase, noTrafficRules } from './police.js';
import { market, wedding } from '../game.js';

// ---------- AI trafik ----------
export function spawnAiCar(e){const r=random();const copN=aiCars.filter(a=>a.police).length;let type=r<.58?'sedan':r<.72?'taxi':r<.86?'panelvan':r<.93?(e.r.main?'dolmus':'sedan'):'moto';if(copN<2&&random()<.06)type='police';
 const m=type==='moto'?createMotoMesh({rider:true}):createVehicleMesh(type,{});const sp=vehicleSpecs[type];aiCars.push({m,e,s:random()*e.len,dir:random()<.5?1:-1,v:(e.r.main?randomRange(10,14):randomRange(6,9))*(type==='moto'?1.15:type==='dolmus'?.9:1),cur:0,h:0,type,L:sp.L,police:type==='police'});}
export function updateAiCars(dt){for(const a of aiCars){if(a.chase)continue;const lane=Math.min(2.4,a.e.r.w/4)*(a.type==='moto'?1.25:1);const p=edgePosition(a.e,a.s,a.dir,lane);const fx=p.fx,fz=p.fz;
  const look=a.L/2+6;const chk=(x,z,rad)=>{const vx=x-p.x,vz=z-p.z;const ah=vx*fx+vz*fz;const lat=Math.abs(-vx*fz+vz*fx);return ah>0&&ah<rad&&lat<2.3;};let desired=a.v;
  if(chk(player.x,player.z,look+4))desired=0;else{for(const b of aiCars)if(b!==a&&chk(b.m.position.x,b.m.position.z,look+b.L/2)){desired=0;break;}if(desired)for(const b of buses)if(chk(b.x,b.z,look+6)){desired=0;break;}}
  // ışıklar
  const nn=a.dir>0?a.e.B:a.e.A;const sg=signals[nn.k];if(sg&&desired>0){const rem=a.dir>0?a.e.len-a.s:a.s;const crossHalf=(a.e.r.v?sg.hw:sg.vw)/2;const stopAt=crossHalf+4.2;const st=signalState(sg,a.e.r.v);
   if(st!=='g'&&rem>stopAt-.8&&rem<stopAt+22&&!(st==='y'&&rem<stopAt+5))desired=Math.min(desired,Math.max(0,(rem-stopAt)*1.1));}
  a.cur+=(desired-a.cur)*Math.min(1,dt*(desired<a.cur?4.5:1.3));const ds=a.cur*dt;a.s+=a.dir>0?ds:-ds;
  if(a.s>a.e.len||a.s<0){const n=a.s>a.e.len?a.e.B:a.e.A;const opts=n.e.filter(e=>e!==a.e&&(a.type!=='dolmus'||e.r.main)&&!(market.open&&e===market.e)&&!(wedding.open&&e===wedding.e));const ne=opts.length?randomPick(opts):a.e;a.dir=ne.A===n?1:-1;a.s=a.dir>0?0:ne.len;if(ne===a.e){a.dir*=-1;a.s=a.dir>0?0:a.e.len;}a.e=ne;}
  const q=edgePosition(a.e,a.s,a.dir,lane);
  // Kavşakta yumuşak dönüş: görünen araç (a.vx, a.vz) yoldaki noktanın biraz arkasından gelir; köşede kavis çizer, yönü de gittiği yöne bakar.
  if(a.vx==null||Math.hypot(q.x-a.vx,q.z-a.vz)>20){a.vx=q.x;a.vz=q.z;}const follow=Math.min(1,dt*5),ox=a.vx,oz=a.vz;a.vx+=(q.x-a.vx)*follow;a.vz+=(q.z-a.vz)*follow;
  a.m.position.set(a.vx,0,a.vz);const moved=Math.hypot(a.vx-ox,a.vz-oz);const hh=moved>.004?Math.atan2(a.vx-ox,a.vz-oz):Math.atan2(q.fx,q.fz);const dh=angleDiff(a.h,hh);a.h+=dh*Math.min(1,dt*7);a.m.rotation.y=a.h;if(a.type==='moto')a.m.rotation.z=-dh*.5;
  // aranan oyuncu: devriye görürse kovalar
  if(a.police&&!chase&&phoneState.wanted>clockMinutes&&player.car&&!noTrafficRules()&&Math.hypot(player.x-q.x,player.z-q.z)<60){startChase(a,'aranma',0);}}}
