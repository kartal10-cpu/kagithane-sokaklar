// Klavye, fare ve dokunmatik girdiler; etkileşim tuşu (E) ve araca binme.
import { $, pk } from './utils.js';
import { canvas, isTouch } from './renderer.js';
import { PL, SHOPS } from '../world/cityBuild.js';
import { pushOut } from '../world/collision.js';
import { NPCS, P, PARKED, PEDS, S, camPitch, camYaw, setCamPitch, setCamYaw } from './state.js';
import { F, choose, dlg, nextLine, toast } from '../ui/dialogue.js';
import { curStep } from '../story/story.js';
import { enterShop, interactInside } from '../world/interiors.js';
import { CUT, MG, MLOCK, PH, SET, animalInteract, blink, carInteract, drawBig, endCut, eventInteract, horn, jobInteract, jump, lockLostAt, lockedHint, mgKey, onEnterCar, onExitCar, paused, pedTalk, phone, radioNext, relTalk, setPause, sitToggle, snack, toggleLights, transportInteract, tryLock, uiOpen, unlock, wave } from '../game.js';

// ---------------- input ----------------
export const keys={};export let dragging=false,lx=0,ly=0,started=false;
addEventListener('keydown',e=>{const k=e.key.toLowerCase();keys[k]=true;if(!started)return;if(MG.on){mgKey(k,e);if(k===' '||k.startsWith('arrow'))e.preventDefault();return;}if(CUT.on){if(['e',' ','enter','escape'].includes(k))endCut();e.preventDefault();return;}if(k==='escape'&&performance.now()-lockLostAt<450){e.preventDefault();return;}if(k==='escape'||k==='p'){e.preventDefault();if(PH.open){phone(false);return;}if(mapOpen){toggleMap();return;}if(paused){setPause(false);return;}if(dlg.open||$('card').style.display==='flex')return;setPause(true);return;}if(paused){keys[k]=false;return;}if(k==='t'&&!dlg.open&&$('card').style.display!=='flex'){phone(!PH.open);return;}if(PH.open){keys[k]=false;return;}if($('card').style.display==='flex'){if(k==='enter'||k===' '||k==='e')$('cB').click();return;}
 if(dlg.open){if((k==='e'||k===' '||k==='enter')&&!dlg.cur.ch)nextLine();if(['1','2','3','4','5','6','7','8'].includes(k))choose(+k-1);e.preventDefault();return;}
 if(k==='r')radioNext();if(k==='h')horn();if(k==='l')toggleLights();if(k==='z')blink('L');if(k==='x')blink('R');if(k==='e')interact();if(k==='f')toggleCar();if(k==='m')toggleMap();if(k===' '){e.preventDefault();jump();}if(k==='c')sitToggle();if(k==='g')wave();if(k==='y')snack();});
addEventListener('keyup',e=>{keys[e.key.toLowerCase()]=false;});
canvas.addEventListener('mousedown',e=>{if(!isTouch&&canvas.requestPointerLock&&started){if(!MLOCK())tryLock();return;}dragging=true;lx=e.clientX;ly=e.clientY;});addEventListener('mouseup',()=>dragging=false);
addEventListener('mousemove',e=>{if(MLOCK()){if(MG.on||uiOpen())return;setCamYaw(camYaw - (e.movementX*.0026*SET.sens));setCamPitch(Math.max(-.45,Math.min(1.2,camPitch+e.movementY*.0022*SET.sens*(SET.invY?-1:1))));return;}if(!dragging)return;setCamYaw(camYaw - ((e.clientX-lx)*.006*SET.sens));setCamPitch(Math.max(.05,Math.min(1.1,camPitch+(e.clientY-ly)*.004*SET.sens*(SET.invY?-1:1))));lx=e.clientX;ly=e.clientY;});
export let joy={x:0,y:0,id:null},camT=null,runT=false;
if(isTouch){document.body.classList.add('touch');$('touch').style.display='block';const J=$('joy'),K=$('knob');
 J.addEventListener('touchstart',e=>{joy.id=e.changedTouches[0].identifier;e.preventDefault();},{passive:false});
 addEventListener('touchmove',e=>{for(const t of e.changedTouches){if(t.identifier===joy.id){const r=J.getBoundingClientRect();let x=(t.clientX-r.left-65)/50,y=(t.clientY-r.top-65)/50;const l=Math.hypot(x,y);if(l>1){x/=l;y/=l;}joy.x=x;joy.y=y;K.style.left=(40+x*40)+'px';K.style.top=(40+y*40)+'px';}else if(camT&&t.identifier===camT.id){setCamYaw(camYaw - ((t.clientX-camT.x)*.008*SET.sens));setCamPitch(Math.max(.05,Math.min(1.1,camPitch+(t.clientY-camT.y)*.005*SET.sens*(SET.invY?-1:1))));camT.x=t.clientX;camT.y=t.clientY;}}e.preventDefault();},{passive:false});
 addEventListener('touchend',e=>{for(const t of e.changedTouches){if(t.identifier===joy.id){joy={x:0,y:0,id:null};K.style.left='40px';K.style.top='40px';}if(camT&&t.identifier===camT.id)camT=null;}});
 canvas.addEventListener('touchstart',e=>{const t=e.changedTouches[0];if(t.clientX>innerWidth*.4)camT={id:t.identifier,x:t.clientX,y:t.clientY};},{passive:true});
 $('tE').addEventListener('touchstart',e=>{e.preventDefault();if(dlg.open){if(!dlg.cur.ch)nextLine();}else interact();},{passive:false});$('tF').addEventListener('touchstart',e=>{e.preventDefault();toggleCar();},{passive:false});
 $('tR').addEventListener('touchstart',e=>{e.preventDefault();runT=!runT;$('tR').style.background=runT?'rgba(242,177,52,.88)':'rgba(255,255,255,.3)';},{passive:false});$('tM').addEventListener('touchstart',e=>{e.preventDefault();toggleMap();},{passive:false});$('tJ').addEventListener('touchstart',e=>{e.preventDefault();jump();},{passive:false});}
export let mapOpen=false;export function toggleMap(){if(P.inside)return;mapOpen=!mapOpen;$('big').style.display=mapOpen?'flex':'none';if(mapOpen)unlock();else tryLock();if(mapOpen)drawBig();}$('big').addEventListener('click',e=>{if(e.target.id==='big')toggleMap();});
export function nearShop(){let b=null,bd=3.2;for(const s of SHOPS){const d=Math.hypot(s.x-P.x,s.z-P.z);if(d<bd){bd=d;b=s;}}const dh=Math.hypot(PL.home.x-P.x,PL.home.z-P.z);if(dh<bd)return 'home';return b;}
export function nearNPC(){let b=null,bd=3;for(const id in NPCS){const n=NPCS[id];if(!n.m.visible)continue;const d=Math.hypot(n.x-P.x,n.z-P.z);if(d<bd){bd=d;b=n;}}return b;}
export function nearPed(){let b=null,bd=2.6;for(const a of PEDS){const d=Math.hypot(a.m.position.x-P.x,a.m.position.z-P.z);if(d<bd){bd=d;b=a;}}return b;}
export function nearCar(){let b=null,bd=3.8;for(const c of PARKED){if(c.locked||c.ambient)continue;const d=Math.hypot(c.x-P.x,c.z-P.z);if(d<bd){bd=d;b=c;}}return b;}
export function interact(){if(P.inside){interactInside();return;}if(jobInteract())return;if(P.car){carInteract();return;}const st=curStep();const n=nearNPC();
 if(n){if(st&&st.who===n.id){st.act();return;}if(st&&st.multi&&st.multi.includes(n.id)&&!S.sig[n.id]){st.act(n.id);return;}npcChat(n);return;}
 const s=nearShop();if(s){enterShop(s);return;}if(eventInteract())return;if(transportInteract())return;if(animalInteract())return;const p=nearPed();if(p){if(!p.stay)p.pause=5;if(!p.sit)p.m.rotation.y=Math.atan2(P.x-p.m.position.x,P.z-p.m.position.z);pedTalk(p);}}
export function npcChat(n){n.m.rotation.y=Math.atan2(P.x-n.x,P.z-n.z);const E=S.ending;const L={
 ali:["Abi bana bi su alır mısın? Şaka şaka. Sana bi şey diyim: Kadir'in minibüsü hep gece çıkıyo.","Elif abla bana matematik çalıştırıyo. Ben de ona mahallenin dedikodusunu anlatıyom."],
 husnu:["Otur bir çay iç. Acele eden yolda kalır.","Baban bu masada tavla oynardı. Hiç yenemedi beni, ama hiç kızmadı."],
 cengo:[F.cengo>=2?"Kardeşim benim! Ne lazımsa söyle.":"Ne var ne yok kanka?","Deniz seni soruyodu. Ben bi şey demedim, merak etme."],
 sukru:["Duydun mu, Yaşar'ın kızı nişanlanmış... yok ben laf taşımam.","Veresiye defteri kalın, kalbim ince."],
 yasar:["Gel otur, saçın uzamış! Ha bu arada, Ferhat İnşaat'ın müdürü de buraya tıraşa geliyo. Ağzı çok laf yapar."],
 kemal:["İş bitmez burada. Tamir işi lazımsa içeri gir, çırak verir.","Baban vidayı sıkarken türkü söylerdi."],
 deniz:[F.deniz>=2?"Gelsene, sana bir kahve borcum var.":"Selam Barış. Afişleri asıyorum, yardım edersen sevinirim.","Bu mahallenin hafızası insanlarda, binalarda değil. Ama binalar da gitmesin."],
 tuna:[F.rusvet?"Kanka! Para işine yaradı mı?":"Barış. Hâlâ inat ediyor musun?"],
 kadir:[F.odedi?"Hesap kapandı delikanlı. Yolun açık olsun.":"Saat işliyor, Barış Demir."],
 ferhat:["Genç adam, gelecek beton ve camdan yapılır. Nostalji karın doyurmaz."],
 gulsum:["Evladım, annene selam söyle. Nermin'in dolmaları gibisi yoktur."]}[n.id]||["Merhaba."];
 let t=pk(L);if(E==='zafer'&&['husnu','cengo','deniz','sukru','yasar','kemal','gulsum','ali'].includes(n.id))t=pk(["Mahallenin kahramanı geliyor!","Sen olmasan bu mahalle şimdi beton yığınıydı.","Demir Oto açılmış, hayırlı olsun!"]);if(E==='yalniz'&&['husnu','cengo','deniz','sukru'].includes(n.id))t=pk(["...","Senin gibilerle konuşacak bir şeyim yok.","Git, paranla mutlu ol."]);
 relTalk(n,t);}
export function toggleCar(){if(P.inside)return;
 if(P.car){const c=P.car;if(Math.abs(c.v)>3){toast('Önce dur!','');return;}let ex=c.x-Math.cos(c.h)*2.2,ez=c.z+Math.sin(c.h)*2.2;[ex,ez]=pushOut(ex,ez,.45);P.x=ex;P.z=ez;onExitCar(c);P.car=null;P.m.visible=true;c.v=0;$('speed').style.display='none';return;}
 const c=nearCar();if(!c){lockedHint();return;}P.car=c;P.m.visible=false;onEnterCar(c);$('speed').style.display='block';toast(c.name,'F ile in');const st=curStep();if(st&&st.car==='cust'&&c===PL.custCar)st.act();}

// Başka dosyalardan değiştirilebilmesi için (import edilen değişkene doğrudan atama yapılamaz):
export function setDragging(value) { return (dragging = value); }
export function setStarted(value) { return (started = value); }
