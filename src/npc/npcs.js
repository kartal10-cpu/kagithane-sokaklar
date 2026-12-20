// Hikaye karakterleri (NPC): kim nerede durur, isim etiketleri.
import { places, shops } from '../world/cityBuild.js';
import { pushOutOfObstacles } from '../world/collision.js';
import { createPerson } from '../world/models.js';
import { npcs, clockMinutes } from '../core/state.js';

// ---------------- NPC definitions ----------------
export const shop=id=>shops.find(s=>s.id===id)||{x:0,z:0,fx:0,fz:0,nx:0,nz:1,name:id,col:'#555',int:'dukkan',id};
export const near=(s,dx,dz)=>({x:s.x+(dx||0),z:s.z+(dz||0)});
export const NPC_DEF={
 ali:{name:'Minik Ali',o:{shirt:'#c0392b',pants:'#3a3f55',scale:.75,hairc:'#2a1c12'},pos:h=>h<21?{x:places.busStopDere.x+3,z:places.busStopDere.z-2}:{x:places.home.x+6,z:places.home.z}},
 husnu:{name:'Hüsnü Amca',o:{shirt:'#6b5a46',jacket:'#4a3f33',pants:'#3a3a3a',hairc:'#cfcfcf',mustache:true,cap:'#3a3530'},pos:h=>near(shop('cinaralti'),2,0)},
 cengo:{name:'Cengo',o:{shirt:'#1f1f1f',jacket:'#2f3b4f',pants:'#2b3a52',hairc:'#1d1611'},pos:h=>h<17?near(shop('cinaralti'),-2.5,0):h<22?{x:places.park.x+38,z:places.park.z+6}:near(shop('emekli'),2,0)},
 sukru:{name:'Bakkal Şükrü',o:{shirt:'#efe9df',apron:'#2c6fbb',pants:'#3a3a3a',hairc:'#5a4a3a',mustache:true},pos:h=>near(shop('sukru'),1.5,0)},
 yasar:{name:'Berber Yaşar',o:{shirt:'#f4f4f4',pants:'#222',hairc:'#111',mustache:true},pos:h=>near(shop('yasar'),1.5,0)},
 kemal:{name:'Kemal Usta',o:{shirt:'#34495e',pants:'#34495e',hairc:'#9a9a9a',mustache:true},pos:h=>near(shop('kemal'),2,0)},
 deniz:{name:'Deniz',o:{shirt:'#c86b3c',pants:'#2b3a52',hairc:'#3b2a1d'},pos:h=>near(shop('kose'),2,0)},
 tuna:{name:'Tuna',o:{shirt:'#ffffff',jacket:'#1b2631',pants:'#1b2631',hairc:'#2a1c12'},pos:h=>near(shop('dem'),2,0)},
 kadir:{name:'Sarı Kadir',o:{shirt:'#e5c35a',jacket:'#3b2f1f',pants:'#222',hairc:'#c9a33a'},pos:h=>near(shop('depo'),3,0)},
 ferhat:{name:'Ferhat Bey',o:{shirt:'#f4f4f4',jacket:'#2c2c2c',pants:'#2c2c2c',hairc:'#7a7a7a'},pos:h=>near(shop('ferhat'),2,0)},
 gulsum:{name:'Gülsüm Teyze',o:{scarf:'#7a3a5a',shirt:'#5a4a4a',pants:'#3a2f2f'},pos:h=>near(shop('cicek'),-3,0)},
};
export function spawnNPCs(){for(const id in NPC_DEF){const d=NPC_DEF[id];const m=createPerson(d.o);const tag=nameTag(d.name);tag.position.set(0,2.35,0);m.add(tag);npcs[id]={id,name:d.name,m,def:d,visible:true};placeNPC(id);}}
export function placeNPC(id){const n=npcs[id];const p=n.def.pos(Math.floor(clockMinutes/60)%24);const [x,z]=pushOutOfObstacles(p.x,p.z,.4);n.m.position.set(x,.16,z);n.x=x;n.z=z;}
export function nameTag(t){const c=document.createElement('canvas');const ctx=c.getContext('2d');ctx.font='700 40px Barlow,system-ui';const w=ctx.measureText(t).width+30;c.width=w;c.height=56;ctx.fillStyle='rgba(0,0,0,.55)';ctx.fillRect(0,0,w,56);ctx.font='700 40px Barlow,system-ui';ctx.fillStyle='#f2c14e';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(t,w/2,30);const tx=new THREE.CanvasTexture(c);tx.encoding=THREE.sRGBEncoding;const s=new THREE.Sprite(new THREE.SpriteMaterial({map:tx,depthWrite:false}));s.scale.set(.45*w/56,.45,1);return s;}
// story-temporary positions override
export const NPC_OVR={};export function setNPC(id,x,z){NPC_OVR[id]={x,z};const n=npcs[id];const [px,pz]=pushOutOfObstacles(x,z,.4);n.m.position.set(px,.16,pz);n.x=px;n.z=pz;}
export function clearOvr(id){delete NPC_OVR[id];placeNPC(id);}
