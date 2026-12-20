// Ana oyun döngüsü: her karede oyuncuyu, kamerayı ve dünyayı günceller.
import { $, angDiff, esc, ri } from './utils.js';
import { camera, isTouch, renderer, scene, sky, sun } from './renderer.js';
import { BLOCKS, DI, dOf } from '../world/layout.js';
import { COLG, PL, cgk } from '../world/cityBuild.js';
import { inCity, pushOut, solidAt, streetAt } from '../world/collision.js';
import { walkAnim } from '../world/models.js';
import { NPCS, P, PARKED, S, camPitch, camYaw, clockMin, setClockMin } from './state.js';
import { F, addMoney, dlg, toast } from '../ui/dialogue.js';
import { shop } from '../npc/npcs.js';
import { FIRE, adv, curStep, removeVan, stepTarget } from '../story/story.js';
import { JOB, sideText } from '../systems/jobs.js';
import { ISC, stepInside } from '../world/interiors.js';
import { edgePos, makeParked, randomEdgeNear, updatePop } from '../npc/population.js';
import { joy, keys, mapOpen, nearCar, nearNPC, nearPed, nearShop, runT, started, toggleCar } from './input.js';
import { drawBig, drawMini } from '../ui/minimap.js';
import { applyTime } from '../systems/time.js';
import { CUT, JB, MG, MLOCK, NEED, PH, animalPrompt, canRun, carPrompt, cutTick, dialogCam, driveCar, eventPrompt, hoursText, jobPrompt, mgTick, paused, phaseATick, phaseCTick, phaseDTick, phaseETick, phaseFTick, skMul, skXP, stepAI, stepPeds, transportPrompt, wxTick } from '../game.js';

// ---------------- main loop ----------------
export let popT=0,hudT=0,lastLoc='',frameN=0;export const clock=new THREE.Clock();
export function setPrompt(pr){const e=$('prompt');e.style.display=pr?'block':'none';if(e.innerHTML!==pr)e.innerHTML=pr;}
export function step(dt){const Tm=performance.now()/1000;if($('card').style.display!=='flex')setClockMin(clockMin + (dt));
 let ix=0,iz=0;if(keys['w']||keys['arrowup'])iz+=1;if(keys['s']||keys['arrowdown'])iz-=1;if(keys['a']||keys['arrowleft'])ix-=1;if(keys['d']||keys['arrowright'])ix+=1;if(isTouch&&joy.id!==null){ix+=joy.x;iz-=joy.y;}if(dlg.open||mapOpen||PH.open||P.danceT>0||CUT.on||$('card').style.display==='flex'){ix=0;iz=0;}
 if(P.inside){stepInside(dt,ix,iz);return;}
 if(P.car){driveCar(dt,ix,iz);}
 else{const run=(keys['shift']||runT)&&canRun();const l=Math.hypot(ix,iz);if(l>.05){const fx=Math.sin(camYaw),fz=Math.cos(camYaw);let vx=fx*iz-fz*ix,vz=fz*iz+fx*ix;const vl=Math.hypot(vx,vz)||1;vx/=vl;vz/=vl;const k=Math.min(1,l);const sp=(run?7.5*skMul('stam',.04):3.6)*k*(NEED.hun<8?.85:1);
   let nx=P.x+vx*sp*dt,nz=P.z+vz*sp*dt;[nx,nz]=pushOut(nx,nz,.35);for(const c of PARKED){const d=Math.hypot(c.x-nx,c.z-nz);if(d<1.9){nx=c.x+(nx-c.x)/d*1.9;nz=c.z+(nz-c.z)/d*1.9;}}if(inCity(nx,nz)){P.x=nx;P.z=nz;}P.h=Math.atan2(vx,vz);P.t+=dt*(run?11:7.5)*k;walkAnim(P.m,P.t,(run?.85:.6)*k);if(MLOCK())P.h=camYaw;}else{walkAnim(P.m,0,0);if(MLOCK()&&!P.seat)P.h=camYaw;}
  const onWalk=BLOCKS.some(b=>P.x>b.x0&&P.x<b.x1&&P.z>b.z0&&P.z<b.z1);P.m.position.set(P.x,onWalk?.16:0,P.z);P.m.rotation.y+=angDiff(P.m.rotation.y,P.h)*Math.min(1,dt*12);}
 if(PL.buyCar){PL.buyCar=false;const s=P.inside?null:{x:P.x,z:P.z};const e=randomEdgeNear(P.x,P.z,0,40,e=>!e.r.main)||randomEdgeNear(P.x,P.z,0,90);if(e){const p=edgePos(e,e.len/2,1,e.r.w/2-1.1);const c=makeParked(p.x,p.z,Math.atan2(p.fx,p.fz),{col:'#b32b25',name:"Senin Şahin'in",fuel:1});c.keep=true;PL.ownCar=c;}}
 stepAI(dt);
 stepPeds(dt);
 for(const id in NPCS){const n=NPCS[id];const d=Math.hypot(n.x-P.x,n.z-P.z);if(d<9)n.m.rotation.y+=angDiff(n.m.rotation.y,Math.atan2(P.x-n.x,P.z-n.z))*Math.min(1,dt*3);n.m.userData.armR.rotation.x=Math.sin(Tm*2+n.x)*.12;}
 popT-=dt;if(popT<=0){popT=.25;updatePop();}
 // story checks
 const st=curStep();
 if(st&&(st.goto)&&!dlg.open){const t=st.goto();const okCar=!st.needCar||(st.needCar==='any'?!!P.car:P.car&&P.car.story===st.needCar);if(t&&Math.hypot(P.x-t.x,P.z-t.z)<st.r&&okCar){if(st.needCar&&P.car){P.car.v=0;}st.act();}else if(t&&Math.hypot(P.x-t.x,P.z-t.z)<st.r&&!okCar){setPrompt(st.needCar==='cust'?'<kbd>!</kbd>Müşteri arabasıyla gelmelisin':'<kbd>!</kbd>Bir arabayla gelmelisin');}}
 if(st&&st.follow&&PL.van)stepVan(dt);
 if(PL.repairJob&&P.car===PL.repairJob){const k=shop('kemal');if(Math.hypot(P.x-k.x,P.z-k.z)<14&&Math.abs(P.car.v)<2){toggleCar();const c=PL.repairJob;scene.remove(c.m);PARKED.splice(PARKED.indexOf(c),1);PL.repairJob=null;const rp=Math.round(ri(350,650)*skMul('usta',.1));addMoney(rp);JB.earn.tamir+=rp;skXP('usta',50);toast('Tamir işi tamam','Kemal Usta ödedi');}}
 if(FIRE){for(const f of FIRE.flames){f.scale.y=1+Math.sin(Tm*12+f.position.x*3)*.3;}for(const p of FIRE.smoke){p.position.y+=p.userData.v*dt;if(p.position.y>30)p.position.y=4;}FIRE.light.intensity=2.5+Math.sin(Tm*20)*.8;}
 // prompt
 let pr='';if(!dlg.open&&!mapOpen){if(P.car)pr=carPrompt();else{const n=nearNPC(),s=nearShop(),p=nearPed(),c=nearCar();if(jobPrompt())pr=jobPrompt();else if(n)pr='<kbd>E</kbd>Konuş: '+esc(n.name)+(st&&(st.who===n.id||(st.multi&&st.multi.includes(n.id)&&!S.sig[n.id]))?' ★':'');else if(s)pr='<kbd>E</kbd>Gir: '+esc(s==='home'?'Evin (Lale Apt.)':s.name+' · '+hoursText(s));else if(eventPrompt())pr=eventPrompt();else if(p)pr='<kbd>E</kbd>Konuş: '+esc(p.name);else if(c)pr='<kbd>F</kbd>Bin: '+esc(c.name);if(!pr)pr=eventPrompt()||transportPrompt()||animalPrompt();}}
 if(!(st&&st.goto&&$('prompt').innerHTML.includes('!')&&!pr))setPrompt(pr);
 hudT-=dt;if(hudT<=0){hudT=.4;const d=dOf(P.x,P.z);const nm=DI[d].n;if(nm!==lastLoc){lastLoc=nm;$('loc').textContent=nm;toast(nm,'Kağıthane Sokaklar');}const r=streetAt(P.x,P.z);$('street').textContent=r?r.name:'';applyTime();sideText();const t=stepTarget();$('oX').textContent=t?(()=>{const dd=Math.hypot(t.x-P.x,t.z-P.z);return dd>1000?(dd/1000).toFixed(1)+' km':Math.round(dd)+' m';})():'';}
 // marker
 const t=stepTarget();if(t){beam.visible=true;beam.position.set(t.x,30,t.z);}else beam.visible=false;if(JOB){beam2.visible=true;beam2.position.set(JOB.to.x,25,JOB.to.z);}else beam2.visible=false;
 // camera
 const dist=P.car?(P.car.spec?P.car.spec.cam:10.5):5.2,ht=P.car?(P.car.spec?P.car.spec.camH:2.3):1.75;const tx=P.x,tz=P.z,ty=ht;let cxp,czp,cyp,f=1,best=null;for(const pt of [Math.max(camPitch,-.22),Math.max(camPitch,.6),Math.max(camPitch,.95),Math.min(camPitch,.12)]){const ax=tx-Math.sin(camYaw)*dist*Math.cos(pt),az=tz-Math.cos(camYaw)*dist*Math.cos(pt),ay=ty+dist*Math.sin(pt);let ff=1;for(let k=1;k<=10;k++){const tt=k/10;const o=solidAt(tx+(ax-tx)*tt,tz+(az-tz)*tt,.25,ty+(ay-ty)*tt,true);if(o){ff=Math.max(.2,(k-1)/10);break;}}if(!best||ff>best[3]+.05)best=[ax,az,ay,ff];if(ff>=.8)break;}[cxp,czp,cyp,f]=best;for(let k=0;k<6&&f>.3;k++){const qx=tx+(cxp-tx)*f,qz=tz+(czp-tz)*f,qy=ty+(cyp-ty)*f;const L=COLG[cgk(qx,qz)];let inC=false;if(L)for(const o of L){if(o.kind==='crown'&&qx>o.x0-.3&&qx<o.x1+.3&&qz>o.z0-.3&&qz<o.z1+.3&&qy>o.y0-.3&&qy<o.h){inC=true;break;}}if(!inC)break;f-=.12;}
 const want=new THREE.Vector3(tx+(cxp-tx)*f,ty+(cyp-ty)*f,tz+(czp-tz)*f);if(camera.position.distanceTo(want)>30)camera.position.copy(want);else camera.position.lerp(want,Math.min(1,dt*(f<1?14:8)));camera.lookAt(tx+Math.sin(camYaw)*2,ty-.1+Math.max(0,.2-camPitch)*7,tz+Math.cos(camYaw)*2);
 const sd=PL.sunDir||new THREE.Vector3(-.5,.8,.4);sun.position.set(tx+sd.x*250,sd.y*250,tz+sd.z*250);sun.target.position.set(tx,0,tz);sky.position.set(camera.position.x,0,camera.position.z);}
export function stepVan(dt){const V=PL.van;const tgt=V.path[V.i+1];const d=Math.hypot(P.x-V.m.position.x,P.z-V.m.position.z);
 if(!tgt){if(d<70){F.depoBiliniyor=true;removeVan();toast('Minibüs depoya girdi','Yıldırım Lojistik Deposu');adv();}else{removeVan();toast('Gözden kaybettin','Ama yönünü gördün: Sanayi');adv();}return;}
 const sp=d>110?2:d>70?6:10;const vx=tgt.x-V.m.position.x,vz=tgt.z-V.m.position.z;const l=Math.hypot(vx,vz);if(l<1.5){V.i++;return;}V.m.position.x+=vx/l*sp*dt;V.m.position.z+=vz/l*sp*dt;V.m.rotation.y=Math.atan2(vx,vz);if(d>260){removeVan();toast('Gözden kaybettin','');adv();}}
export const beam=new THREE.Mesh(new THREE.CylinderGeometry(1.2,1.2,60,16,1,true),new THREE.MeshBasicMaterial({color:0xf2b134,transparent:true,opacity:.28,depthWrite:false,side:THREE.DoubleSide,fog:false}));scene.add(beam);export const beam2=beam.clone();beam2.material=beam.material.clone();beam2.material.color.set(0x63b3ff);scene.add(beam2);
export function frame(){requestAnimationFrame(frame);const dt=Math.min(.05,clock.getDelta());phaseATick(dt);if(MG.on){mgTick(dt);}else if(started&&!paused){step(dt);wxTick(dt);phaseCTick(dt);phaseDTick(dt);phaseETick(dt);phaseFTick(dt);if(CUT.on)cutTick(dt);else dialogCam(dt);}else if(!started){const T_=performance.now()/1000;camera.position.set(Math.sin(T_*.05)*260+80,120,Math.cos(T_*.05)*260+200);camera.lookAt(0,0,100);sky.position.copy(camera.position);}
 renderer.render(P.inside?ISC:scene,camera);frameN++;if(started&&!P.inside&&frameN%2===0)drawMini();if(mapOpen&&frameN%20===0)drawBig();}
