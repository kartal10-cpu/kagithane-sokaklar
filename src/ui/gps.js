// Haritada işaret koyma ve en kısa yolu (GPS rotası) bulma.
import { byId } from '../core/utils.js';
import { scene } from '../core/renderer.js';
import { roadNodes } from '../world/layout.js';
import { isInsideCity } from '../world/collision.js';
import { player, cameraYaw } from '../core/state.js';
import { toast } from './dialogue.js';
import { stepTarget } from '../story/story.js';
import { currentJob } from '../systems/jobs.js';
import { MS, drawBig } from './minimap.js';
import { objectiveBeam } from '../core/loop.js';

// ---------- GPS / işaret ----------
export let WP=null,ROUTE=null,routeT=0,routeTgt=null;
export function setWP(p){WP=p?{x:p.x,z:p.z}:null;routeT=0;}
export function nearestNodeTo(x,z){let b=null,bd=1e9;for(const n of roadNodes.values()){const d=(n.x-x)*(n.x-x)+(n.z-z)*(n.z-z);if(d<bd){bd=d;b=n;}}return b;}
export function dijkstra(a,b){const dist=new Map([[a.k,0]]),prev=new Map(),done=new Set();const open=[[0,a]];while(open.length){let mi=0;for(let i=1;i<open.length;i++)if(open[i][0]<open[mi][0])mi=i;const [d,n]=open[mi];open[mi]=open[open.length-1];open.pop();if(done.has(n.k))continue;done.add(n.k);if(n===b)break;
 for(const e of n.e){const o=e.A===n?e.B:e.A;const nd=d+e.len;if(nd<(dist.has(o.k)?dist.get(o.k):1e9)){dist.set(o.k,nd);prev.set(o.k,n);open.push([nd,o]);}}}
 if(!done.has(b.k))return null;const path=[];let c=b;while(c&&path.length<5000){path.unshift(c);c=prev.get(c.k);}return path;}
export function routeTarget(){if(WP)return WP;const t=stepTarget();if(t)return t;if(currentJob)return {x:currentJob.to.x,z:currentJob.to.z};return null;}
export function updateRoute(){const t=routeTarget();routeTgt=t;if(!t||player.inside){ROUTE=null;return;}const d=Math.hypot(t.x-player.x,t.z-player.z);if(d<35){ROUTE=[{x:player.x,z:player.z},{x:t.x,z:t.z}];return;}
 const a=nearestNodeTo(player.x,player.z),b=nearestNodeTo(t.x,t.z);const path=a&&b?dijkstra(a,b):null;if(!path){ROUTE=null;return;}const pts=[{x:player.x,z:player.z}];
 // ilk düğüm arkadaysa atla
 if(path.length>1){const p0=path[0],p1=path[1];const dot=(p0.x-player.x)*(p1.x-p0.x)+(p0.z-player.z)*(p1.z-p0.z);if(dot<0)path.shift();}
 for(const n of path)pts.push({x:n.x,z:n.z});pts.push({x:t.x,z:t.z});ROUTE=pts;}
export function routeLen(){if(!ROUTE)return 0;let L=0;for(let i=1;i<ROUTE.length;i++)L+=Math.hypot(ROUTE[i].x-ROUTE[i-1].x,ROUTE[i].z-ROUTE[i-1].z);return L;}
export function drawRouteMini(ctx,W,z){if(!ROUTE)return;ctx.save();ctx.translate(W/2,W/2);ctx.rotate(-cameraYaw+Math.PI);ctx.scale(z,z);ctx.lineJoin=ctx.lineCap='round';const col=WP?'#c08cff':'#f2b134';
 for(const [lw,c] of [[11/z,'rgba(0,0,0,.55)'],[7/z,col]]){ctx.strokeStyle=c;ctx.lineWidth=lw;ctx.beginPath();ROUTE.forEach((p,i)=>{const x=(p.x-player.x)*MS,y=(p.z-player.z)*MS;i?ctx.lineTo(x,y):ctx.moveTo(x,y);});ctx.stroke();}ctx.restore();}
export function drawRouteBig(ctx,T_){if(!ROUTE)return;ctx.save();ctx.lineJoin=ctx.lineCap='round';for(const [lw,c] of [[7,'rgba(0,0,0,.6)'],[4,WP?'#c08cff':'#f2b134']]){ctx.strokeStyle=c;ctx.lineWidth=lw;ctx.beginPath();ROUTE.forEach((p,i)=>{const [x,y]=T_(p.x,p.z);i?ctx.lineTo(x,y):ctx.moveTo(x,y);});ctx.stroke();}
 if(WP){const [x,y]=T_(WP.x,WP.z);ctx.fillStyle='#c08cff';ctx.strokeStyle='#000';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x,y);ctx.arc(x,y-16,9,Math.PI*.8,Math.PI*2.2);ctx.closePath();ctx.fill();ctx.stroke();ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(x,y-16,3.5,0,7);ctx.fill();}ctx.restore();}
export const beamWP=objectiveBeam.clone();beamWP.material=objectiveBeam.material.clone();beamWP.material.color.set(0xb97cff);scene.add(beamWP);beamWP.visible=false;
byId('bigc').addEventListener('click',e=>{e.stopPropagation();const r=byId('bigc').getBoundingClientRect();const x=(e.clientX-r.left)/r.width*1700-850,z=(e.clientY-r.top)/r.height*1700-850;
 if(WP&&Math.hypot(WP.x-x,WP.z-z)<40){setWP(null);toast('İşaret kaldırıldı','');}else if(isInsideCity(x,z)){setWP({x,z});toast('İşaret kondu','Mor rota seni oraya götürür');}updateRoute();drawBig();});

// Başka dosyalardan değiştirilebilmesi için (import edilen değişkene doğrudan atama yapılamaz):
export function assignWP(value) { return (WP = value); }
export function setRouteT(value) { return (routeT = value); }
