// Yan görevler.
import { randomPick, random } from '../core/utils.js';
import { scene } from '../core/renderer.js';
import { roadEdges, districtEdgesX, districtEdgesZ, riverX, sidewalkWidth } from '../world/layout.js';
import { buildingLots, places, addCollider, lotFront, signTexture } from '../world/cityBuild.js';
import { pushOutOfObstacles } from '../world/collision.js';
import { createPerson, personMaterial, animateWalk } from '../world/models.js';
import { bag, npcs, player, parkedCars, money } from '../core/state.js';
import { F, addItem, addMoney, say, toast } from '../ui/dialogue.js';
import { findShop } from '../npc/npcs.js';
import { edgePosition, makeParkedCar } from '../npc/population.js';
import { enterOrExitCar } from '../core/input.js';
import { saveGame } from '../systems/save.js';
import { sendMsg } from '../ui/phone.js';
import { setWP } from '../ui/gps.js';
import { randomRange } from '../core/periodic.js';
import { findCurbSpot } from '../vehicles/ownership.js';
import { animals, createCatMesh, edgeAround } from '../npc/animals.js';
import { speechBubble } from '../world/events/market.js';
import { addSkillXp } from '../player/skills.js';
import { sideQuestFlags, addRelationship } from '../npc/relationships.js';

// ---------- YAN GÖREVLER ----------
export const SQ={active:null,done:new Set()};
export const SQDEF={
 cengo:{t:"Cengo'nun çay ocağı",intro:"Kanka bir hayalim var: Çınaraltı'nın yanına küçük bir çay ocağı açacağım. Semaver lazım, Usta Yedek Parça'da ikinci el bir tane varmış. Alıp getirir misin? Parasını sonra veririm, söz!",steps:[{d:"Usta Yedek Parça'dan semaveri al (₺ 300)",shop:'parca',buy:300,item:'Semaver'},{d:"Semaveri Cengo'ya götür",talk:'cengo'}],done:"Kanka bu semaver efsane! Çay ocağı yarından itibaren açık. Senin çayın bedava, ömür boyu! Al paranı da.",reward:()=>{sideQuestFlags.cengoOcak=true;addMoney(300);addRelationship('cengo',15);buildOcak();}},
 deniz:{t:'Dere temizliği',intro:"Barış, dere kenarı çöp doldu. Belediye gelmiyor, biz temizleyelim mi? Dereboyu'nda dere kenarındaki 6 çöp torbasını topla, ben de gönüllüleri çağırayım.",steps:[{d:'Dere kenarındaki çöp torbalarını topla',collect:6},{d:"Deniz'e dön",talk:'deniz'}],done:"Harikasın! Dereye bak, nefes aldı sanki. Mahalle bunu konuşacak, söz veriyorum.",reward:()=>{addRelationship('deniz',15);F.itibar++;}},
 husnu:{t:'Eski fotoğraflar',intro:"Evlat, gençliğimizden bir fotoğraf albümü vardı, Terzi Nuri'ye emanet etmiştim. İçinde baban da var. Gidip alır mısın? Dizlerim tutmuyor.",steps:[{d:"Terzi Nuri'den albümü al (Dereboyu)",shop:'terzi',item:'Fotoğraf albümü'},{d:"Albümü Hüsnü Amca'ya götür",talk:'husnu'}],done:"İşte bu… Bak bu Hayri, bıyıklı olan. Arkadaki de benim, gençken. Bu fotoğrafı sen al evlat, babanın yüzü hep evinde olsun.",reward:()=>{addRelationship('husnu',15);places.furn.add('tablo');addItem('Babanın fotoğrafı');}},
 elif:{t:'Kayıt günü',intro:"Abi üniversite kaydım için Belediye'den ikametgâh almam lazım. Benimle gelir misin? Memurlar beni hep geri çeviriyor.",steps:[{d:"Elif'le birlikte Kuyulu Belediyesi'ne git (Elif peşinden gelecek)",escort:true}],done:"Abi sağ ol! Belge tamam. Sen yanımdayken memur bir şey diyemedi. Kayıt da tamam artık!",reward:()=>{addRelationship('elif',20);}},
 ali:{t:'Kayıp kedi',intro:"Abiii, Sarman kayboldu! Sarı, kuyruğu kalın. En son Sanayi tarafında görmüşler. Bulursan sana resmimi veririm!",steps:[{d:"Sarman'ı Sanayi'de bul, Ali'ye getir",cat:true}],done:"SARMAAAN! Abi sen bir kahramansın! Al bu resmi ben yaptım. Bu sensin, süper kahraman Barış!",reward:()=>{addRelationship('ali',20);addItem("Ali'nin resmi");}},
 kemal:{t:'Usta işi',intro:"Evlat, Ihlamurlu'da bir müşterinin şanzımanı dağıldı. Usta Yedek Parça'dan dişliyi al, arabayı da getir. Hayri'nin işi gibi temiz olsun.",steps:[{d:"Usta Yedek Parça'dan şanzıman dişlisini al (₺ 400)",shop:'parca',buy:400,item:'Şanzıman dişlisi'},{d:"Müşteri arabasını Kemal Usta'ya getir",tow:true}],done:"Eline sağlık evlat. Al bu da senin payın. Babana çekmişsin, elin yatkın.",reward:()=>{addRelationship('kemal',15);addSkillXp('usta',100);addMoney(1200);}}};
export let SQX={};
export function sqStart(id){SQ.active={id,st:0};sqStep();saveGame();}
export function sqCur(){return SQ.active&&SQDEF[SQ.active.id].steps[SQ.active.st];}
export function sqStep(){const s=sqCur();if(!s)return;toast('Yan görev: '+SQDEF[SQ.active.id].t,s.d);
 if(s.shop){const sh=findShop(s.shop);setWP({x:sh.x,z:sh.z});}
 if(s.talk){const n=npcs[s.talk];if(n)setWP({x:n.x,z:n.z});}
 if(s.collect){SQX.trash=[];const segs=places.riverSeg||[[districtEdgesZ[2]+20,780]];for(let i=0;i<s.collect;i++){const sg=randomPick(segs);const z=randomRange(sg[0]+5,sg[1]-5);const x=riverX+(random()<.5?-1:1)*randomRange(10.6,12.4);const m=new THREE.Mesh(new THREE.SphereGeometry(.38,8,6),personMaterial('#1f2a1f'));m.scale.set(1,1.15,1);m.position.set(x,.5,z);m.castShadow=true;scene.add(m);SQX.trash.push(m);}setWP({x:riverX+11,z:SQX.trash[0].position.z});}
 if(s.escort){const h=places.home;SQX.elif=createPerson({shirt:'#2c6fbb',pants:'#2a2a2a',hairc:'#3b2a1d',hs:'long'});SQX.elif.position.set(h.x+1,.16,h.z);setWP({x:h.x,z:h.z});SQX.met=false;}
 if(s.cat){const e=edgeAround(districtEdgesX[4]+150,districtEdgesZ[2]-140,10,160)||roadEdges[5];const off=e.r.w/2+sidewalkWidth*.8;const q=edgePosition(e,randomRange(5,e.len-5),1,off);const m=createCatMesh();m.traverse(o=>{if(o.isMesh)o.material=personMaterial('#d9822b');});m.position.set(q.x,.16,q.z);const a={kind:'cat',m,e,s:0,dir:1,side:1,off,st:'sit',t:1e9,ph:0,free:true,follow:0,v:.5,name:'Sarman',keep:true,special:true};animals.push(a);SQX.cat=a;sendMsg('ali',"Abi Sarman'ı Sanayi'de, Fabrika Caddesi taraflarında görmüşler! Sarı kuyruklu, unutma!");}
 if(s.tow){const l=randomPick(buildingLots.filter(l=>l.d==='ihlamur'));const sp=findCurbSpot(lotFront(l).x,lotFront(l).z)||{x:lotFront(l).x,z:lotFront(l).z,h:0};const c=makeParkedCar(sp.x,sp.z,sp.h,{type:'sedan',name:'Şanzımanı dağılan Doğan',col:'#8a6a4a',fuel:.5});c.keep=true;c.job=true;SQX.car=c;setWP({x:sp.x,z:sp.z});}}
export function sqNext(){SQ.active.st++;if(SQ.active.st>=SQDEF[SQ.active.id].steps.length){return;}sqStep();saveGame();}
export function sqFinish(){const id=SQ.active.id,q=SQDEF[id];SQ.done.add(id);SQ.active=null;setWP(null);const n=npcs[id];say(n?n.name:'',[q.done],()=>{q.reward();toast('Yan görev tamam: '+q.t,'İlişkin güçlendi');saveGame();});}
export function sqTalk(id){const s=sqCur();if(s&&s.talk===id){if(s.item&&!bag[s.item]){}const need=SQDEF[SQ.active.id].steps[SQ.active.st-1];if(need&&need.item&&!bag[need.item]){say(npcs[id].name,['Hani getirecektin? '+need.item+' sende değil gibi.']);return true;}if(need&&need.item)addItem(need.item,-1);SQ.active.st++;sqFinish();return true;}return false;}
export function sqPrompt(){const s=sqCur();if(!s||!s.shop)return '';const sh=findShop(s.shop);if(Math.hypot(sh.x-player.x,sh.z-player.z)<4.5&&!player.car)return '<kbd>E</kbd>'+(s.buy?s.item+' satın al (₺ '+s.buy+')':s.item+'\'nü al');return '';}
export function sqInteract(){const s=sqCur();if(!s||!s.shop||player.car)return false;const sh=findShop(s.shop);if(Math.hypot(sh.x-player.x,sh.z-player.z)>=4.5)return false;if(s.buy){if(money<s.buy){toast('Paran yetmiyor','₺ '+s.buy+' lazım');return true;}addMoney(-s.buy);}addItem(s.item);say(s.shop==='terzi'?'Terzi Nuri':'Yedek Parçacı',[s.shop==='terzi'?'Hüsnü\'nün albümü mü? Al evladım, sararmış ama sağlam. Hayri\'yi çok severdim.':'Al bakalım, sağlam mal, garantisi bende.'],()=>sqNext());return true;}
export function sqTick(dt){const s=sqCur();if(!s)return;
 if(s.collect&&SQX.trash){for(let i=SQX.trash.length-1;i>=0;i--){const m=SQX.trash[i];if(Math.hypot(m.position.x-player.x,m.position.z-player.z)<1.8&&!player.car){scene.remove(m);SQX.trash.splice(i,1);toast('Çöp torbası toplandı',(s.collect-SQX.trash.length)+'/'+s.collect);if(SQX.trash.length)setWP({x:SQX.trash[0].position.x,z:SQX.trash[0].position.z});}}if(!SQX.trash.length){SQX.trash=null;sqNext();}}
 if(s.escort&&SQX.elif){const m=SQX.elif;const d=Math.hypot(m.position.x-player.x,m.position.z-player.z);if(!SQX.met){if(d<4){SQX.met=true;speechBubble(m,'Hadi abi, gidelim!',2.4);setWP({x:places.belediye.x,z:places.belediye.z});}}
  else{if(player.car){m.visible=false;}else{if(!m.visible){m.visible=true;m.position.set(player.x-Math.sin(player.h)*1.6,.16,player.z-Math.cos(player.h)*1.6);}if(d>2){const sp=Math.min(d>6?7:3.8,d)*dt;const dx=(player.x-m.position.x)/d,dz=(player.z-m.position.z)/d;let nx=m.position.x+dx*sp,nz=m.position.z+dz*sp;[nx,nz]=pushOutOfObstacles(nx,nz,.35);m.position.x=nx;m.position.z=nz;m.rotation.y=Math.atan2(dx,dz);m.userData._t=(m.userData._t||0)+dt*8;animateWalk(m,m.userData._t,.6);}else animateWalk(m,0,0);}
   if(Math.hypot(player.x-places.belediye.x,player.z-places.belediye.z)<9&&(d<5||player.car)){scene.remove(m);SQX.elif=null;SQ.active.st++;say('Elif',[SQDEF.elif.done],()=>{SQDEF.elif.reward();SQ.done.add('elif');SQ.active=null;setWP(null);toast('Yan görev tamam: Kayıt günü','Elif seninle gurur duyuyor');saveGame();});}}}
 if(s.cat&&SQX.cat){const a=SQX.cat;if(a.follow>0)a.follow=1e9;const n=npcs.ali;if(a.follow>0&&n&&Math.hypot(a.m.position.x-n.x,a.m.position.z-n.z)<4.5){scene.remove(a.m);animals.splice(animals.indexOf(a),1);SQX.cat=null;SQ.active.st++;say('Minik Ali',[SQDEF.ali.done],()=>{SQDEF.ali.reward();SQ.done.add('ali');SQ.active=null;setWP(null);toast('Yan görev tamam: Kayıp kedi','Ali seni süper kahraman ilan etti');saveGame();});}}
 if(s.tow&&SQX.car){const k=findShop('kemal');if(player.car===SQX.car&&Math.hypot(player.x-k.x,player.z-k.z)<14&&Math.abs(player.car.v)<2){if(!bag['Şanzıman dişlisi']){toast('Dişli eksik','Önce Usta Yedek Parça\'dan dişliyi al');return;}addItem('Şanzıman dişlisi',-1);enterOrExitCar();scene.remove(SQX.car.m);parkedCars.splice(parkedCars.indexOf(SQX.car),1);SQX.car=null;SQ.active.st++;sqFinish();}}}
export function buildOcak(){if(BUILT_OCAK)return;BUILT_OCAK=true;const s=findShop('cinaralti');const x=s.x+s.nz*6+s.nx*1.2,z=s.z-s.nx*6+s.nz*1.2;const g=new THREE.Group();const st=new THREE.Mesh(new THREE.BoxGeometry(1.6,1,.8),personMaterial('#7a4a26'));st.position.y=.66;g.add(st);const sm=new THREE.Mesh(new THREE.CylinderGeometry(.18,.22,.55,12),new THREE.MeshStandardMaterial({color:0xc9a43a,metalness:.7,roughness:.3}));sm.position.set(-.3,1.45,0);g.add(sm);const [t]=signTexture("Cengo'nun Çay Ocağı",'#7a3b2e');const sg=new THREE.Mesh(new THREE.PlaneGeometry(2,.4),new THREE.MeshBasicMaterial({map:t,side:THREE.DoubleSide}));sg.position.set(0,2.2,0);g.add(sg);g.position.set(x,.16,z);scene.add(g);addCollider({x0:x-.8,x1:x+.8,z0:z-.4,z1:z+.4,h:1.2,kind:'ocak'});}
export let BUILT_OCAK=false;
