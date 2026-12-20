// Bayram süslemeleri ve bayram günü olayları.
import { linearColor, randomPick } from '../../core/utils.js';
import { scene } from '../../core/renderer.js';
import { MAT } from '../textures.js';
import { GB } from '../geometry.js';
import { COLG, PL, addCol, cgk } from '../cityBuild.js';
import { person } from '../models.js';
import { player } from '../../core/state.js';
import { EVDEF, evActive } from './calendar.js';

// ---------- bayram ----------
export const BAY={built:false,g:null,car:null};
export function buildBayram(){if(BAY.built||!PL.plaza)return;BAY.built=true;const g=new THREE.Group();const pl=PL.plaza,b=pl.b;const gb=new GB();const cols=['#d62b20','#f4f4f4','#d62b20','#e0a02a','#2c6fbb','#2f8a4c'];
 const lines=[];const per=[[b.x0+6,b.z0+6,b.x1-6,b.z0+6],[b.x1-6,b.z0+6,b.x1-6,b.z1-6],[b.x1-6,b.z1-6,b.x0+6,b.z1-6],[b.x0+6,b.z1-6,b.x0+6,b.z0+6],[b.x0+6,b.z0+6,b.x1-6,b.z1-6],[b.x1-6,b.z0+6,b.x0+6,b.z1-6]];
 for(const [x0,z0,x1,z1] of per){const L=Math.hypot(x1-x0,z1-z0);const n=Math.floor(L/1.2);for(let i=0;i<n;i++){const t=i/n,t2=(i+.5)/n;const sag=k=>6-Math.sin(k*Math.PI)*1.6;const ax=x0+(x1-x0)*t,az=z0+(z1-z0)*t,bx=x0+(x1-x0)*(t+.8/n),bz=z0+(z1-z0)*(t+.8/n),mx=x0+(x1-x0)*t2,mz=z0+(z1-z0)*t2;const col=linearColor(cols[i%cols.length]);
  const P1=[ax,sag(t),az],P2=[bx,sag(t+.8/n),bz],P3=[mx,sag(t2)-.55,mz];gb.quad(P1,P2,P3,P3,[0,0,1],[0,0,1,1],col);gb.quad(P2,P1,P3,P3,[0,0,-1],[0,0,1,1],col);}
  for(const [x,z] of [[x0,z0]])gb.box(x-.08,0,z-.08,x+.08,6.2,z+.08,linearColor('#ddd'));}
 const pm=gb.mesh(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.8,side:THREE.DoubleSide}),false);g.add(pm);
 // atlıkarınca
 const car=new THREE.Group();const base=new THREE.Mesh(new THREE.CylinderGeometry(4,4.2,.4,24),new THREE.MeshStandardMaterial({color:linearColor('#c9a43a'),roughness:.5}));base.position.y=.2;car.add(base);const roof=new THREE.Mesh(new THREE.ConeGeometry(4.6,1.8,24),new THREE.MeshStandardMaterial({color:linearColor('#d62b20'),roughness:.6}));roof.position.y=4.2;car.add(roof);const pole=new THREE.Mesh(new THREE.CylinderGeometry(.25,.25,3.6,10),new THREE.MeshStandardMaterial({color:linearColor('#f4f4f4')}));pole.position.y=2.2;car.add(pole);
 BAY.horses=[];for(let i=0;i<8;i++){const a=i/8*Math.PI*2;const h=new THREE.Group();const st=new THREE.Mesh(new THREE.CylinderGeometry(.04,.04,3.4,6),MAT.metal);st.position.y=1.9;h.add(st);const body=new THREE.Mesh(new THREE.BoxGeometry(.4,.45,1.1),new THREE.MeshStandardMaterial({color:linearColor(randomPick(['#f4f4f4','#8a5a3a','#2a2a2a','#e0a02a'])),roughness:.5}));body.position.y=1.2;h.add(body);const hd=new THREE.Mesh(new THREE.BoxGeometry(.25,.5,.3),body.material);hd.position.set(0,1.55,.55);h.add(hd);h.position.set(Math.sin(a)*3.1,0,Math.cos(a)*3.1);h.rotation.y=a+Math.PI/2;car.add(h);BAY.horses.push(body);}
 car.position.set(pl.x+30,0,pl.z+28);g.add(car);BAY.car=car;addCol({x0:pl.x+26,x1:pl.x+34,z0:pl.z+24,z1:pl.z+32,h:4,kind:'fair',off:true});BAY.col=COLG[cgk(pl.x+30,pl.z+28)].slice(-1)[0];
 // pamuk şeker ve balon
 const cart=new THREE.Mesh(new THREE.BoxGeometry(1.4,1,.8),new THREE.MeshStandardMaterial({color:linearColor('#e86aa0'),roughness:.6}));cart.position.set(pl.x-24,.6,pl.z+26);g.add(cart);const cc=new THREE.Mesh(new THREE.SphereGeometry(.4,12,10),new THREE.MeshStandardMaterial({color:linearColor('#ffb6d9'),roughness:1}));cc.position.set(pl.x-24,1.5,pl.z+26);g.add(cc);
 const bs=person({shirt:'#2c6fbb',cap:'#c0392b'});scene.remove(bs);bs.position.set(pl.x+8,0,pl.z-26);g.add(bs);BAY.balloons=[];for(let i=0;i<9;i++){const bl=new THREE.Mesh(new THREE.SphereGeometry(.28,10,8),new THREE.MeshStandardMaterial({color:linearColor(randomPick(['#d62b20','#2c6fbb','#e0a02a','#2f8a4c','#e86aa0','#7a3fa0'])),roughness:.3}));bl.scale.y=1.2;bl.position.set(.3+Math.sin(i)*.5,3+i%3*.4,Math.cos(i)*.5);bs.add(bl);BAY.balloons.push(bl);}
 g.visible=false;scene.add(g);BAY.g=g;}
export function bayramTick(dt){const on=evActive(EVDEF[3]);if(on&&!BAY.built&&PL.plaza&&Math.hypot(PL.plaza.x-player.x,PL.plaza.z-player.z)<300)buildBayram();if(!BAY.built)return;BAY.g.visible=on;if(BAY.col)BAY.col.off=!on;if(!on)return;const tt=performance.now()/1000;BAY.car.rotation.y+=dt*.5;BAY.horses.forEach((h,i)=>h.position.y=1.2+Math.sin(tt*2+i)*.25);BAY.balloons.forEach((b,i)=>{b.position.y=3+i%3*.4+Math.sin(tt*1.5+i)*.08;});}
