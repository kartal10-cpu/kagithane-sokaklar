// Ara sahneler ve konuşma kamerası.
import { byId } from '../core/utils.js';
import { camera, scene, skyDome } from '../core/renderer.js';
import { riverX } from '../world/layout.js';
import { places } from '../world/cityBuild.js';
import { obstacleAt } from '../world/collision.js';
import { npcs, player } from '../core/state.js';
import { dlg } from '../ui/dialogue.js';
import { findShop } from '../npc/npcs.js';

// ---------- ARA SAHNELER ----------
export const CUT={on:false};
export function playCut(shots,onEnd){if(!shots||!shots.length){onEnd&&onEnd();return;}CUT.on=true;CUT.shots=shots;CUT.i=0;CUT.t=0;CUT.onEnd=onEnd;document.body.classList.add('cine');}
export function cutTick(dt){const s=CUT.shots[CUT.i];CUT.t+=dt;const k=Math.min(1,CUT.t/s.dur);const e=k<.5?2*k*k:1-Math.pow(-2*k+2,2)/2;const f=s.from(),to=s.to?s.to():f,l=s.look(),l2=s.look2?s.look2():l;camera.position.set(f[0]+(to[0]-f[0])*e,f[1]+(to[1]-f[1])*e,f[2]+(to[2]-f[2])*e);camera.lookAt(l[0]+(l2[0]-l[0])*e,l[1]+(l2[1]-l[1])*e,l[2]+(l2[2]-l[2])*e);skyDome.position.set(camera.position.x,0,camera.position.z);
 scene.fog.near=Math.max(scene.fog.near,300);scene.fog.far=Math.max(scene.fog.far,1700);byId('cineTxt').textContent=s.text||'';if(k>=1){CUT.i++;CUT.t=0;if(CUT.i>=CUT.shots.length)endCut();}}
export function endCut(){if(!CUT.on)return;CUT.on=false;document.body.classList.remove('cine');byId('cineTxt').textContent='';const f=CUT.onEnd;CUT.onEnd=null;if(f)f();}
export const shopShot=(id,dist,h,side,text,dur)=>{return {from:()=>{const s=findShop(id);return [s.fx+s.nx*dist*1.6-s.nz*side*dist,h*1.8,s.fz+s.nz*dist*1.6+s.nx*side*dist];},to:()=>{const s=findShop(id);return [s.fx+s.nx*dist-s.nz*side*dist*.3,h,s.fz+s.nz*dist+s.nx*side*dist*.3];},look:()=>{const s=findShop(id);return [s.fx,2.4,s.fz];},dur:dur||5,text};};
export const CUTS={
 0:()=>[{from:()=>[-120,210,720],to:()=>[160,140,420],look:()=>[0,0,0],look2:()=>[0,0,100],dur:6,text:'Kağıthane. Bir İstanbul mahallesi: dere, çarşı, sanayi… ve bitmeyen dertler.'},{from:()=>[riverX+140,70,760],to:()=>[riverX+70,26,780],look:()=>[riverX,0,640],dur:4.5,text:'Dereboyu. Barış iki yıl sonra eve dönüyor.'},{from:()=>[player.x+26,12,player.z+26],to:()=>[player.x+6,3.2,player.z+6],look:()=>[player.x,1.6,player.z],dur:4,text:'"Mahalle aynı mahalle mi?"'}],
 1:()=>[shopShot('demir',22,9,1,'Sanayi. Babasının tamirhanesi Demir Oto. Kepenk paslanmış, kapıda Kadir\'in kâğıdı.',6)],
 2:()=>[{from:()=>[places.plaza.x-90,40,places.plaza.z+120],to:()=>[places.plaza.x-20,14,places.plaza.z+60],look:()=>[places.plaza.x,6,places.plaza.z],dur:5,text:'Çarşı Meydanı. Ferhat İnşaat\'ın afişleri her köşede: "Dere Rezidans · Geleceğe yatırım."'},shopShot('kose',12,4,-1,'Köşe Kafe. Deniz bir dilekçe başlatmak üzere.',4)],
 3:()=>[shopShot('depo',30,12,1,'Yıldırım Lojistik. Sarı Kadir\'in deposu. Saat işliyor.',5.5)],
 4:()=>[shopShot('cinaralti',40,18,1,'Gece yarısı. Dereboyu\'ndan duman yükseliyor.',4.5),shopShot('cinaralti',10,3,-1,'Çınaraltı Kahvesi yanıyor!',3.5)],
 5:()=>[{from:()=>[places.belediye.x+60,30,places.belediye.z+90],to:()=>[places.belediye.x+8,5,places.belediye.z+22],look:()=>[places.belediye.x,7,places.belediye.z-6],dur:6,text:'Kuyulu Belediyesi. Bugün mahallenin kaderi oylanacak.'}]};
export const ECUTS={zafer:()=>[shopShot('demir',14,4,1,"Demir Oto'nun kepengi yeniden açıldı. Tabelayı Kemal Usta astı.",6),shopShot('cinaralti',12,4,-1,'Çınaraltı\'nda çaylar yine demleniyor.',5)],yarim:()=>[{from:()=>[riverX+40,18,300],to:()=>[riverX+14,6,420],look:()=>[riverX,0,520],dur:6,text:'Dere akmaya devam ediyor. Mücadele de.'}],kurtulus:()=>[shopShot('cinaralti',14,4,1,'Geç gelen doğru da doğrudur. Mahalle affetmeyi bilir.',6)],yalniz:()=>[{from:()=>[riverX+30,10,600],to:()=>[riverX+12,3,520],look:()=>[riverX,0,460],dur:7,text:'Su akar, yatağını bulur. Barış ise yalnız.'}]};
export function playChapterCut(i){const f=CUTS[i];if(f)playCut(f());}
export function playEndingCut(t){const f=ECUTS[t];if(f)playCut(f());}
// konuşma kamerası
export let DC={n:null};
export function dialogCam(dt){for(const id in npcs){const sp=npcs[id].m.children.find(c=>c.isSprite);if(sp)sp.visible=!dlg.open;}if(!dlg.open||player.inside||player.car||!dlg.cur)return;const nm=dlg.cur.w&&dlg.cur.w.includes(' · ')?dlg.cur.w.split(' · ')[0]:(dlg.cur.w||dlg.cur.who);let n=null;for(const id in npcs){const q=npcs[id];if(q.name===nm&&q.m.visible){n=q;break;}}
 if(n)DC.n=n;else if(nm==='Barış'&&DC.n){n=DC.n;}else return;const d=Math.hypot(n.x-player.x,n.z-player.z);if(d>7)return;let vx=n.x-player.x,vz=n.z-player.z;const l=Math.hypot(vx,vz)||1;vx/=l;vz/=l;const px=-vz,pz=vx;const spk=nm==='Barış';
 const A=spk?[n.x+vx*2.4+px*1.3,n.z+vz*2.4+pz*1.3]:[player.x-vx*2.4+px*1.3,player.z-vz*2.4+pz*1.3],B=spk?[n.x+vx*2.4-px*1.3,n.z+vz*2.4-pz*1.3]:[player.x-vx*2.4-px*1.3,player.z-vz*2.4-pz*1.3],Cc=[(player.x+n.x)/2+px*3.4,(player.z+n.z)/2+pz*3.4],D=[(player.x+n.x)/2-px*3.4,(player.z+n.z)/2-pz*3.4];
 const tgx=spk?player.x:n.x,tgz=spk?player.z:n.z;let pos=null;for(const c of [A,B,Cc,D]){if(!obstacleAt(c[0],c[1],.3,1.9,true)&&!obstacleAt((c[0]+tgx)/2,(c[1]+tgz)/2,.1,1.8,true)){pos=c;break;}}if(!pos)return;const hs=spk?1.6:1.55*n.m.scale.y+.05;const tgt=spk?[player.x,hs,player.z]:[n.x,hs,n.z];const w=new THREE.Vector3(pos[0],Math.max(1.55,hs+.3),pos[1]);camera.position.lerp(w,Math.min(1,dt*4));camera.lookAt(tgt[0],tgt[1],tgt[2]);}
