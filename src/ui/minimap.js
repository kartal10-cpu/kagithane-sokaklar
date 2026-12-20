// Köşedeki küçük harita ve büyük harita ekranı.
import { byId } from '../core/utils.js';
import { BLOCKS, DI, DMAP, MX, MZ, ROADS, RX } from '../world/layout.js';
import { BLD, PL, SHOPS } from '../world/cityBuild.js';
import { player, cameraYaw } from '../core/state.js';
import { stepTarget } from '../story/story.js';
import { currentJob } from '../systems/jobs.js';
import { WP, drawBusesMini, drawOwnedBig, drawOwnedMini, drawRouteBig, drawRouteMini, staticIcons } from '../game.js';

// ---------------- minimap ----------------
export let miniC=null;export const MS=0.25;
export function buildMini(){const s=MS;const W=Math.ceil(1700*s);const c=document.createElement('canvas');c.width=W;c.height=W;const x=c.getContext('2d');x.fillStyle='#4d5a3a';x.fillRect(0,0,W,W);x.save();x.scale(s,s);x.translate(850,850);
 x.fillStyle='#3a3a3c';x.fillRect(-820,-820,1640,1640);for(const b of BLOCKS){x.fillStyle=DI[b.d].kind==='park'?'#5f7d3e':'#9b958a';x.fillRect(b.x0,b.z0,b.x1-b.x0,b.z1-b.z0);}
 x.fillStyle='#5f7d3e';for(const b of BLOCKS)if(DI[b.d].kind==='plaza'){x.fillStyle='#b9ad95';x.fillRect(b.x0+6,b.z0+6,b.x1-b.x0-12,b.z1-b.z0-12);}
 x.fillStyle='#d1c9b8';for(const B of BLD)x.fillRect(B.x0,B.z0,B.x1-B.x0,B.z1-B.z0);x.fillStyle='#3f7fa0';x.fillRect(RX-7,MZ[2],14,1000);
 for(const r of ROADS){x.fillStyle=r.main?'#efe3c2':'#cfcabe';if(r.v)x.fillRect(r.c-r.w/2,r.a,r.w,r.b-r.a);else x.fillRect(r.a,r.c-r.w/2,r.b-r.a,r.w);}
 for(const S_ of SHOPS){x.fillStyle=S_.col;x.beginPath();x.arc(S_.fx,S_.fz,5,0,7);x.fill();}x.fillStyle='#63b3ff';x.beginPath();x.arc(PL.home.fx,PL.home.fz,7,0,7);x.fill();
 staticIcons(x);x.restore();miniC=c;}
export const mc=byId('mini').getContext('2d'),bc=byId('bigc').getContext('2d');
export function drawMini(){const W=380;const z=1.9;mc.save();mc.fillStyle='#4d5a3a';mc.fillRect(0,0,W,W);mc.translate(W/2,W/2);mc.rotate(-cameraYaw+Math.PI);mc.scale(z,z);mc.drawImage(miniC,-(player.x+850)*MS,-(player.z+850)*MS);mc.restore();
 mc.save();mc.translate(W/2,W/2);mc.rotate(-(player.car?player.car.h:player.h)+cameraYaw);mc.fillStyle='#fff';mc.strokeStyle='#000';mc.lineWidth=2;mc.beginPath();mc.moveTo(0,-13);mc.lineTo(9,10);mc.lineTo(0,5);mc.lineTo(-9,10);mc.closePath();mc.fill();mc.stroke();mc.restore();
 const mk=(t,col)=>{if(!t)return;const dx=(t.x-player.x)*MS*z,dz=(t.z-player.z)*MS*z;const a=-cameraYaw+Math.PI,c=Math.cos(a),s=Math.sin(a);let rx=c*dx-s*dz,rz=s*dx+c*dz;const l=Math.hypot(rx,rz);if(l>W/2-16){rx*=(W/2-16)/l;rz*=(W/2-16)/l;}mc.fillStyle=col;mc.strokeStyle='#000';mc.lineWidth=2;mc.beginPath();mc.arc(W/2+rx,W/2+rz,10,0,7);mc.fill();mc.stroke();};
 drawRouteMini(mc,W,z);drawBusesMini(mc,W,z);drawOwnedMini(mc,W,z);mk(stepTarget(),'#f2b134');if(WP)mk(WP,'#c08cff');if(currentJob)mk({x:currentJob.to.x,z:currentJob.to.z},'#63b3ff');if(PL.repairJob)mk({x:PL.repairJob.x,z:PL.repairJob.z},'#9be37a');
 mc.save();mc.translate(W/2,W/2);mc.rotate(-cameraYaw+Math.PI);mc.fillStyle='#f2c14e';mc.font='bold 22px sans-serif';mc.textAlign='center';mc.textBaseline='middle';mc.fillText('K',0,-W/2+20);mc.restore();}
export function drawBig(){const W=1000,s=W/1700;bc.fillStyle='#4d5a3a';bc.fillRect(0,0,W,W);bc.drawImage(miniC,0,0,W,W);const T_=(x,z)=>[(x+850)*s,(z+850)*s];bc.textAlign='center';bc.textBaseline='middle';
 const seen=new Set();for(let j=0;j<5;j++)for(let i=0;i<5;i++){const d=DI[DMAP[j][i]];const [x,y]=T_((MX[i]+MX[i+1])/2,(MZ[j]+MZ[j+1])/2);const k=d.n+Math.floor(i/2)+Math.floor(j/2);if(seen.has(d.n+i+j))continue;seen.add(d.n+i+j);bc.font='800 18px Barlow,system-ui';bc.fillStyle='rgba(0,0,0,.55)';bc.fillText(d.n.toUpperCase(),x+1,y+1);bc.fillStyle='#ffe2a8';bc.fillText(d.n.toUpperCase(),x,y);}
 bc.font='600 11px Barlow,system-ui';for(const S_ of SHOPS){if(['dukkan'].includes(S_.type))continue;const [x,y]=T_(S_.fx,S_.fz);bc.fillStyle='rgba(0,0,0,.7)';bc.fillText(S_.name,x+1,y-9);bc.fillStyle='#fff';bc.fillText(S_.name,x,y-10);}
 const [hx,hy]=T_(PL.home.fx,PL.home.fz);bc.font='800 13px Barlow';bc.fillStyle='#63b3ff';bc.fillText('EVİN',hx,hy-12);
 drawRouteBig(bc,T_);drawOwnedBig(bc,T_);const t=stepTarget();if(t){const [x,y]=T_(t.x,t.z);bc.fillStyle='#f2b134';bc.strokeStyle='#000';bc.lineWidth=2;bc.beginPath();bc.arc(x,y,9,0,7);bc.fill();bc.stroke();}
 const [px,py]=T_(player.x,player.z);bc.save();bc.translate(px,py);bc.rotate(-(player.car?player.car.h:player.h)+Math.PI);bc.fillStyle='#fff';bc.strokeStyle='#000';bc.lineWidth=2;bc.beginPath();bc.moveTo(0,-11);bc.lineTo(8,8);bc.lineTo(0,4);bc.lineTo(-8,8);bc.closePath();bc.fill();bc.stroke();bc.restore();}
