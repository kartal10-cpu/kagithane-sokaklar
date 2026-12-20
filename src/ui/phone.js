// Oyun içi telefon: rehber, mesajlar, bildirimler, aramalar ve uygulama ekranları.
import { byId, randomPick } from '../core/utils.js';
import { places } from '../world/cityBuild.js';
import { bag, npcs, player, storyState, clockMinutes, money } from '../core/state.js';
import { F, dlg, say, toast } from './dialogue.js';
import { CH, curStep, stepTarget } from '../story/story.js';
import { currentJob } from '../systems/jobs.js';
import { isMapOpen, toggleMap } from '../core/input.js';
import { clearKeys, dayN, fmtT, setPause, showPause } from './pause.js';
import { soundEffects, WP, setWP, tryLockPointer, unlockPointer } from '../game.js';

// ---------- telefon ----------
export const CONTACTS={anne:{n:'Annem',r:'Lale Apartmanı No:7',c:'#c0567a',home:true},elif:{n:'Elif',r:'Kız kardeşin',c:'#2c6fbb',home:true},
 ali:{n:'Minik Ali',r:'Mahallenin çocuğu',c:'#c0392b'},husnu:{n:'Hüsnü Amca',r:'Çınaraltı Kahvesi, Dereboyu',c:'#7b4a26'},cengo:{n:'Cengo',r:'Çocukluk arkadaşın',c:'#2f3b4f'},
 sukru:{n:'Bakkal Şükrü',r:"Şükrü'nün Bakkalı, Kuyulu",c:'#2c6fbb'},yasar:{n:'Berber Yaşar',r:'Berber, Çarşı',c:'#4a6a9a'},kemal:{n:'Kemal Usta',r:'Kemal Usta Oto, Sanayi',c:'#34495e'},
 deniz:{n:'Deniz',r:'Köşe Kafe, Çarşı',c:'#c86b3c'},tuna:{n:'Tuna',r:'Ferhat İnşaat',c:'#1b2631'},kadir:{n:'Sarı Kadir',r:'Yıldırım Lojistik',c:'#b8962e'},
 ferhat:{n:'Ferhat Bey',r:'Ferhat İnşaat, Yenikent',c:'#555'},gulsum:{n:'Gülsüm Teyze',r:'Komşu, Ihlamurlu',c:'#7a3a5a'}};
export const NAME2ID={};for(const id in CONTACTS)NAME2ID[CONTACTS[id].n]=id;NAME2ID['Annen Nermin']='anne';
export const PH={open:false,view:'home',msgs:[],met:{anne:true,elif:true},sent:{},stats:{earn:0,spend:0},thread:null};
export function markMet(who){who=String(who||'').split(' · ')[0];const id=NAME2ID[who];if(id&&!PH.met[id]){PH.met[id]=true;}}
export const unread=()=>PH.msgs.filter(m=>!m.read).length;
export function badge(){const u=unread();for(const id of ['hbPhoneBd']){const e=byId(id);e.textContent=u;e.style.display=u?'inline-block':'none';}}
export function sendMsg(from,t){PH.msgs.push({from,t,time:clockMinutes,read:false});PH.met[from]=true;badge();notify(from,t);if(PH.open&&PH.view==='msgs')renderPhone();}
export let notifQ=[],notifOn=false;
export function notify(from,t){notifQ.push([from,t]);if(!notifOn)nextNotif();}
export function nextNotif(){const n=notifQ.shift();if(!n){notifOn=false;return;}notifOn=true;const c=CONTACTS[n[0]]||{n:n[0],c:'#555'};const e=byId('notif');e.innerHTML='';const av=document.createElement('div');av.className='nav';av.style.background=c.c;av.textContent=c.n[0];const tx=document.createElement('div');const b=document.createElement('b');b.textContent=c.n;const s=document.createElement('span');s.textContent=n[1].length>90?n[1].slice(0,88)+'…':n[1];tx.append(b,s);const h=document.createElement('small');h.textContent='T: oku';e.append(av,tx,h);e.classList.add('on');soundEffects.ping();setTimeout(()=>{e.classList.remove('on');setTimeout(nextNotif,450);},4200);}
export let actx=null;export function beep(){try{actx=actx||new (window.AudioContext||window.webkitAudioContext)();const t=actx.currentTime;for(const [f,d] of [[880,0],[1320,.12]]){const o=actx.createOscillator(),g=actx.createGain();o.frequency.value=f;g.gain.setValueAtTime(0,t+d);g.gain.linearRampToValueAtTime(.08,t+d+.01);g.gain.exponentialRampToValueAtTime(.0001,t+d+.18);o.connect(g).connect(actx.destination);o.start(t+d);o.stop(t+d+.2);}}catch(e){}}
// hikâyeye bağlı mesajlar
export const MSGS={
 '0.0':()=>[['anne',"Oğlum otobüsten indin mi? Yavaş gel, sokaklar değişti biraz. Annen."]],
 '0.1':()=>[['elif',"ABİİ! Ali haber verdi, döndün mü?? Annem pencereden ayrılmıyor. Lale Apartmanı, Kuyulu. Haritaya bak, M tuşu."]],
 '0.3':()=>[['cengo',"KANKAAA! Döndüğünü duydum. Çınaraltı'na gel, Dereboyu'nda derenin yanında. Hüsnü Amca da burada."]],
 '1.0':()=>[['kemal',"Evlat, Kemal Usta ben. Sanayideyim, dükkâna uğra. Konuşacaklarımız var."]],
 '1.4':()=>[['anne',"Oğlum saat geç oldu, neredesin? Yemeğin ocakta. Dikkat et kendine."]],
 '2.0':()=>[['deniz',"Merhaba Barış, ben Deniz. Numaranı Cengo verdi. Köşe Kafe'ye (Çarşı) uğrayabilir misin? Mahalle için önemli."]],
 '2.3':()=>[['tuna',"Kanka, Tuna ben, liseden! Köşe Kafe'nin önündeyim. Bir dakika konuşalım mı?"]],
 '3.0':()=>[['kadir',"Süre doluyor Barış Demir. Ben unutmam, unutturmam da."],['kemal',"Evlat dükkâna gel. Senetle ilgili aklıma bir şey geldi."]],
 '4.0':()=>[['cengo',"BARIŞ ÇINARALTI YANIYOR!!! HÜSNÜ AMCA İÇERİDE, KOŞ!!!"]],
 '4.4':()=>[['elif',"Abi duyduk, iyi misin? Hüsnü Amca nasıl? Annem dua ediyor."]],
 '5.0':()=>F.rusvet?[['elif',"Abi... Deniz abla bir şeyler duymuş. Tuna'dan para aldığını söylüyorlar. Doğru değil, di mi?"],['husnu',"Evlat, bugün meclis var. Ne yaptıysan yaptın, şimdi doğru olanı yapma zamanı."]]:[['deniz',"Afişler asıldı, salon dolacak. Belediye'de görüşürüz. İyi ki geldin Barış."],['husnu',"Evlat, bugün meclis. Herkes seni bekliyor."]],
 'end':()=>({zafer:[['elif',"ABİ! Gurur duyuyorum seninle! Annem mutluluktan ağlıyor!"],['cengo',"Demir Oto'nun açılışına davul zurna getiriyorum, haberin olsun 😄"]],yarim:[['kemal',"İyi iş evlat. Bitmedi ama, bunu unutma. Dükkân seni bekliyor."]],kurtulus:[['cengo',"...Kahveye gel. Çayın benden. Konuşacağız ama."]],yalniz:[['anne',"Oğlum... akşam yemeğine gelecek misin? Elif odasından çıkmıyor."]]}[storyState.ending]||[])
};
export function phoneHook(){if(dlg.open||byId('card').style.display==='flex')return;const key=storyState.ending?'end':storyState.ch+'.'+storyState.st;if(PH.sent[key]||!MSGS[key])return;PH.sent[key]=true;MSGS[key]().forEach((m,i)=>setTimeout(()=>sendMsg(m[0],m[1]),900+i*5200));}
// telefonla arama
export const CALL={anne:["Alo oğlum? Yemek yedin mi? Bak üşütme.","Kemal Usta'ya selam söyle. Babanın en iyi dostuydu.","Elif yine ders çalışıyor, gece yarısına kadar."],elif:["Abi! Ders çalışıyorum, çabuk söyle. Ama söyle tabii.","Ali'ye matematik öğretiyorum, kafası çalışıyor aslında.","Abi bana çikolata alır mısın? Şaka şaka. Al ama."],
 ali:["Abiii! Telefonum var artık, babamın eskisi!","Abi Kadir'in minibüsü yine sanayide dolanıyo."],husnu:["Evlat, telefonda konuşmayı sevmem. Kahveye gel, yüz yüze konuşalım."],cengo:["Kanka söyle! Halı saha var akşam, gelirsin di mi?","Bugün kahvede Hüsnü Amca beni yine tavlada yendi. Bu adam yenilmiyor."],
 sukru:["Alo, Şükrü. Ekmek bitti, yarın sabah gel. Ha bu arada Yaşar'ın kızı..."],yasar:["Berber Yaşar! Saçın uzadıysa gel, bekletmem."],kemal:["Evlat, elim yağlı, kısa kes. İş var mı diye mi sordun? Dükkâna gel, hep var."],
 deniz:["Barış? Afiş asıyorum, kısa konuşalım. Kafeye uğra."],tuna:["Kanka meşgulüm, toplantıdayım. Sonra ararım."],kadir:["Bu numarayı nereden buldun? ...Paramı ne zaman getiriyorsun?"],ferhat:["Ferhat Bey şu an müsait değil. (Sekreter kapattı.)"],gulsum:["Evladım, sen misin? Allah razı olsun, annene selam söyle."]};
export function npcPos(id){if(CONTACTS[id]&&CONTACTS[id].home)return {x:places.home.x,z:places.home.z};const n=npcs[id];return n?{x:n.x,z:n.z}:null;}
export function callC(id){const c=CONTACTS[id];const st=curStep();let line;if(st&&st.who===id){line="Neredesin? Yanıma gel, konuşmamız lazım. Yerimi işaretliyorum.";setWP(npcPos(id));}else if(storyState.ending==='yalniz'&&['cengo','deniz','husnu'].includes(id))line="(Telefon çalıyor, çalıyor... açan yok.)";else line=randomPick(CALL[id]||['Alo?']);phone(false);setTimeout(()=>say(c.n+' · telefon',[line]),250);}
export function phone(v){if(v&&(player.inside==null)&&false){}PH.open=v;byId('phone').classList.toggle('open',v);if(v)unlockPointer();else tryLockPointer();if(v){PH.view='home';renderPhone();clearKeys();}}
export const APPS=[['tasks','Görevler','#e0a02a','✓'],['msgs','Mesajlar','#2f9e5a','✉'],['cont','Rehber','#3b7bd0','☎'],['map','Harita','#7a5ad0','⌖'],['wallet','Cüzdan','#b0503a','₺'],['set','Ayarlar','#5d6670','⚙']];
export function phEl(tag,cls,txt){const e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e;}
export function phHead(title){const h=phEl('div','ph');const b=phEl('button','pback','‹');b.setAttribute('aria-label','Geri');b.onclick=()=>{if(PH.view==='thread'){PH.view='msgs';}else PH.view='home';renderPhone();};h.append(b,phEl('b','',title));return h;}
export function renderPhone(){const B=byId('pBody');B.innerHTML='';byId('pTime').textContent=fmtT(clockMinutes);const v=PH.view;
 if(v==='home'){B.append(phEl('div','pclock',fmtT(clockMinutes)),phEl('div','pdate','Gün '+dayN()+' · Kuyulu'));const g=phEl('div','pgrid');for(const [id,n,c,ic] of APPS){const b=phEl('button','papp');const i=phEl('i','',ic);i.style.background=c;b.append(i,phEl('span','',n));if(id==='msgs'&&unread()){b.append(phEl('em','bd',unread()));}b.onclick=()=>openApp(id);g.append(b);}B.append(g);
  const st=curStep();if(st){const cd=phEl('div','pcard');cd.append(phEl('b','',CH[storyState.ch].k+' · '+CH[storyState.ch].t),phEl('div','',st.d));cd.onclick=()=>openApp('tasks');cd.style.cursor='pointer';B.append(cd);}}
 else if(v==='tasks'){B.append(phHead('Görevler'));const c=CH[storyState.ch];const st=curStep();const t=stepTarget();
  const cd=phEl('div','pcard hi');cd.append(phEl('small','',c?c.k+' · '+c.t:'SERBEST MOD'),phEl('div','',st?byId('oD').textContent:'Hikâye bitti. Kuyulu\'da hayat devam ediyor.'));if(t){cd.append(phEl('small','',Math.round(Math.hypot(t.x-player.x,t.z-player.z))+' m uzakta'));const b=phEl('button','pbtn',WP?'Hikâye rotasına dön':'Rota açık');b.disabled=!WP;b.onclick=()=>{setWP(null);renderPhone();};cd.append(b);}B.append(cd);
  if(currentJob){const j=phEl('div','pcard');j.append(phEl('small','','YAN İŞ'),phEl('div','',`${currentJob.item}: ${currentJob.from.name} → ${currentJob.to.name} · ${currentJob.pay} ₺`));const b=phEl('button','pbtn','Rotayı göster');b.onclick=()=>{setWP({x:currentJob.to.x,z:currentJob.to.z});renderPhone();};j.append(b);B.append(j);}
  if(places.repairJob){const j=phEl('div','pcard');j.append(phEl('small','','TAMİR İŞİ'),phEl('div','','Arızalı arabayı Kemal Usta\'ya götür.'));const b=phEl('button','pbtn','Arabayı işaretle');b.onclick=()=>{setWP({x:places.repairJob.x,z:places.repairJob.z});renderPhone();};j.append(b);B.append(j);}
  B.append(phEl('div','psec','BÖLÜMLER'));CH.forEach((ch,i)=>{const r=phEl('div','prow'+(i<storyState.ch?' done':i===storyState.ch?' cur':' lock'));r.append(phEl('span','',i<storyState.ch?'✓':i===storyState.ch?'▶':'·'),phEl('span','',i<=storyState.ch?ch.k+' · '+ch.t:ch.k+' · ???'));B.append(r);});
  B.append(phEl('div','psec','KARARLARIN'));const dec=[];if(F.itibar!==0||storyState.ch>0)dec.push('Mahallede itibarın: '+(F.itibar>=2?'yüksek':F.itibar>=1?'iyi':F.itibar<0?'düşük':'orta'));if(F.kadirOfke)dec.push("Sarı Kadir'e kafa tuttun");if(F.takip===true)dec.push('Minibüsün peşine düştün');if(F.takip===false)dec.push('Minibüsü kovalamak yerine mahalleye haber verdin');if(F.depoBiliniyor)dec.push("Kadir'in deposunu buldun");if(F.rusvet)dec.push("Tuna'nın 10.000 ₺'sini aldın");else if(storyState.ch>2||(storyState.ch===2&&storyState.st>3))dec.push('Rüşveti reddettin');if(F.imzaBelediye)dec.push('Dilekçeyi belediyeye teslim ettin');if(F.odedi)dec.push('Babanın borcunu ödedin');if(F.kanit)dec.push('Sahte senedin kanıtını buldun');if(F.hastane)dec.push("Hüsnü Amca'yı zamanında yetiştirdin");if(F.tanik)dec.push('Tuna mecliste konuşmayı kabul etti');if(F.itiraf)dec.push('Mecliste itiraf ettin');
  if(!dec.length)dec.push('Henüz önemli bir karar vermedin.');for(const d of dec)B.append(phEl('div','prow','• '+d));}
 else if(v==='msgs'){B.append(phHead('Mesajlar'));const th={};for(const m of PH.msgs)(th[m.from]||(th[m.from]=[])).push(m);const ids=Object.keys(th).sort((a,b)=>th[b][th[b].length-1].time-th[a][th[a].length-1].time);
  if(!ids.length)B.append(phEl('div','pempty','Henüz mesaj yok.'));for(const id of ids){const L=th[id];const last=L[L.length-1];const c=CONTACTS[id];const r=phEl('button','pthr');const av=phEl('i','pav',c.n[0]);av.style.background=c.c;const tx=phEl('div','');tx.append(phEl('b','',c.n),phEl('span','',last.t));r.append(av,tx);const u=L.filter(m=>!m.read).length;if(u)r.append(phEl('em','bd',u));r.onclick=()=>{PH.thread=id;PH.view='thread';renderPhone();};B.append(r);}}
 else if(v==='thread'){const id=PH.thread,c=CONTACTS[id];B.append(phHead(c.n));for(const m of PH.msgs.filter(m=>m.from===id)){m.read=true;const w=phEl('div','bub');w.append(phEl('div','',m.t),phEl('small','','Gün '+(Math.floor(m.time/1440)+1)+' · '+fmtT(m.time)));B.append(w);}badge();const r=phEl('div','prow');const b1=phEl('button','pbtn','Ara');b1.onclick=()=>callC(id);r.append(b1);if(npcPos(id)){const b2=phEl('button','pbtn alt','Konumu işaretle');b2.onclick=()=>{setWP(npcPos(id));phone(false);toast('İşaret kondu',c.n);};r.append(b2);}B.append(r);setTimeout(()=>B.scrollTop=1e5,0);}
 else if(v==='cont'){B.append(phHead('Rehber'));for(const id in CONTACTS){if(!PH.met[id])continue;const c=CONTACTS[id];const r=phEl('div','pcon');const av=phEl('i','pav',c.n[0]);av.style.background=c.c;const tx=phEl('div','');tx.append(phEl('b','',c.n),phEl('span','',c.r));const b1=phEl('button','pbtn','Ara');b1.onclick=()=>callC(id);const b2=phEl('button','pbtn alt','⌖');b2.title='Konumu işaretle';b2.setAttribute('aria-label',c.n+' konumunu işaretle');b2.onclick=()=>{const p=npcPos(id);if(p){setWP(p);phone(false);toast('İşaret kondu',c.n);}};r.append(av,tx,b1,b2);B.append(r);}
  const n=Object.keys(CONTACTS).filter(i=>!PH.met[i]).length;if(n)B.append(phEl('div','pempty',n+' kişiyle henüz tanışmadın.'));}
 else if(v==='wallet'){B.append(phHead('Cüzdan'));const cd=phEl('div','pcard hi');cd.append(phEl('small','','BAKİYE'),phEl('div','pbig','₺ '+money.toLocaleString('tr-TR')));B.append(cd);const s=phEl('div','pcard');s.append(phEl('div','','Toplam kazanç: ₺ '+PH.stats.earn.toLocaleString('tr-TR')),phEl('div','','Toplam harcama: ₺ '+PH.stats.spend.toLocaleString('tr-TR')));B.append(s);
  B.append(phEl('div','psec','ÇANTA'));const it=Object.entries(bag).filter(a=>a[1]>0);if(!it.length)B.append(phEl('div','pempty','Çanta boş.'));for(const [k,c] of it)B.append(phEl('div','prow','• '+k+(c>1?' ×'+c:'')));
  if(!F.odedi&&storyState.ch>=1&&storyState.ch<=3){const d=phEl('div','pcard warn');d.append(phEl('small','','BORÇ'),phEl('div','',"Sarı Kadir'e senet: ₺ 5.000"));B.append(d);}}}
export function openApp(id){if(id==='map'){phone(false);if(!player.inside&&!isMapOpen)toggleMap();return;}if(id==='set'){phone(false);setPause(true);showPause('set');return;}PH.view=id;renderPhone();}
byId('pHome').addEventListener('click',()=>{PH.view='home';renderPhone();});

// Başka dosyalardan değiştirilebilmesi için (import edilen değişkene doğrudan atama yapılamaz):
export function setRenderPhone(value) { return (renderPhone = value); }
